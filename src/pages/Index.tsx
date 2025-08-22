import { useState, useEffect } from "react";
import { 
  Calendar, 
  Users, 
  DollarSign, 
  TrendingUp, 
  Clock, 
  AlertTriangle,
  User,
  Package,
  BarChart3,
  ArrowUp,
  ArrowDown
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import DashboardLayout from "@/components/DashboardLayout";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { formatDateOnlyBR, formatTimeOnlyBR, getNowBR } from '@/lib/dateUtils';

interface Appointment {
  id: string;
  client_name: string;
  service_name: string;
  appointment_date: string;
  status: string;
  employee_name?: string;
}

interface Product {
  id: string;
  name: string;
  current_stock: number;
  min_stock: number;
  unit: string;
}

const Index = () => {
  const [todayAppointments, setTodayAppointments] = useState<Appointment[]>([]);
  const [appointmentsCount, setAppointmentsCount] = useState(0);
  const [stockAlerts, setStockAlerts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [stockLoading, setStockLoading] = useState(true);
  const [todayRevenue, setTodayRevenue] = useState(0);
  const [weeklyRevenue, setWeeklyRevenue] = useState<{day: string, value: number, label: string}[]>([]);
  const [revenueLoading, setRevenueLoading] = useState(true);
  const [newClientsCount, setNewClientsCount] = useState(0);
  const [clientsLoading, setClientsLoading] = useState(true);
  const [totalClientsCount, setTotalClientsCount] = useState(0);
  const [totalClientsLoading, setTotalClientsLoading] = useState(true);
  const [servicesDistribution, setServicesDistribution] = useState<{name: string, value: number, color: string}[]>([]);
  const [servicesLoading, setServicesLoading] = useState(true);
  const { toast } = useToast();

  const maxRevenue = weeklyRevenue.length > 0 ? Math.max(...weeklyRevenue.map(d => d.value)) : 0;

  const currentDate = getNowBR().toLocaleDateString('pt-BR', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: 'America/Sao_Paulo'
  });

  useEffect(() => {
    fetchTodayAppointments();
    fetchStockAlerts();
    fetchTodayRevenue();
    fetchWeeklyRevenue();
    fetchNewClients();
    fetchTotalClients();
    fetchServicesDistribution();
  }, []);

  const fetchTodayAppointments = async () => {
    try {
      const today = new Date();
      const startOfDay = new Date(today.getFullYear(), today.getMonth(), today.getDate());
      const endOfDay = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1);
      
      const { data, error } = await supabase
        .from('appointments')
        .select(`
          *,
          customers(name, phone),
          employees(name),
          services(name, price, duration_minutes)
        `)
        .gte('appointment_date', startOfDay.toISOString())
        .lt('appointment_date', endOfDay.toISOString())
        .order('appointment_date', { ascending: true });

      if (error) throw error;
      
      console.log('Agendamentos encontrados para hoje:', data?.length || 0);
      console.log('Data de hoje (startOfDay):', startOfDay.toISOString());
      console.log('Data de hoje (endOfDay):', endOfDay.toISOString());
      if (data && data.length > 0) {
        console.log('Primeiro agendamento:', data[0]);
      }
      
      const formattedAppointments = data?.map(apt => ({
        id: apt.id,
        client_name: apt.customers?.name || 'Cliente não encontrado',
        service_name: apt.services?.name || 'Serviço não encontrado',
        appointment_date: apt.appointment_date,
        status: apt.status,
        employee_name: apt.employees?.name
      })) || [];
      
      setTodayAppointments(formattedAppointments);
      setAppointmentsCount(formattedAppointments.length);
    } catch (error) {
      console.error('Error fetching appointments:', error);
      setTodayAppointments([]);
      setAppointmentsCount(0);
    } finally {
      setLoading(false);
    }
  };

  const fetchNewClients = async () => {
    try {
      const today = getNowBR();
      const weekStart = new Date(today);
      weekStart.setDate(today.getDate() - today.getDay());
      weekStart.setHours(0, 0, 0, 0);
      
      const { data, error } = await supabase
        .from('customers')
        .select('id, created_at')
        .gte('created_at', weekStart.toISOString());

      if (error) throw error;
      
      setNewClientsCount(data?.length || 0);
    } catch (error) {
      console.error('Error fetching new clients:', error);
      setNewClientsCount(0);
    } finally {
      setClientsLoading(false);
    }
  };

  const fetchTotalClients = async () => {
    try {
      const { data, error } = await supabase
        .from('customers')
        .select('id', { count: 'exact' });

      if (error) throw error;
      
      setTotalClientsCount(data?.length || 0);
    } catch (error) {
      console.error('Error fetching total clients:', error);
      setTotalClientsCount(0);
    } finally {
      setTotalClientsLoading(false);
    }
  };

  const fetchServicesDistribution = async () => {
    try {
      const { data, error } = await supabase
        .from('appointments')
        .select(`
          services(name)
        `)
        .eq('status', 'concluido');

      if (error) throw error;

      const serviceCounts: { [key: string]: number } = {};
      data?.forEach(appointment => {
        const serviceName = appointment.services?.name;
        if (serviceName) {
          serviceCounts[serviceName] = (serviceCounts[serviceName] || 0) + 1;
        }
      });

      const total = Object.values(serviceCounts).reduce((sum, count) => sum + count, 0);
      const colors = ['#8B5CF6', '#06B6D4', '#10B981', '#F59E0B', '#EF4444', '#F97316'];
      
      const distribution = Object.entries(serviceCounts)
        .map(([name, count], index) => ({
          name,
          value: total > 0 ? Math.round((count / total) * 100) : 0,
          color: colors[index % colors.length]
        }))
        .sort((a, b) => b.value - a.value)
        .slice(0, 6);

      setServicesDistribution(distribution);
    } catch (error) {
      console.error('Error fetching services distribution:', error);
      setServicesDistribution([]);
    } finally {
      setServicesLoading(false);
    }
  };

  const fetchStockAlerts = async () => {
    try {
      const { data, error } = await supabase
        .from('products')
        .select('id, name, current_stock, min_stock, unit')
        .order('current_stock', { ascending: true });

      if (error) {
        console.log('Products table not found or error:', error.message);
        setStockAlerts([]);
        return;
      }

      const lowStockProducts = (data || []).filter(product => 
        product.current_stock <= product.min_stock
      );
      
      setStockAlerts(lowStockProducts);
    } catch (error) {
      console.error('Error fetching stock alerts:', error);
      setStockAlerts([]);
    } finally {
      setStockLoading(false);
    }
  };

  const fetchTodayRevenue = async () => {
    try {
      const today = new Date();
      const startOfDay = new Date(today.getFullYear(), today.getMonth(), today.getDate());
      const endOfDay = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1);
      
      const { data, error } = await supabase
        .from('appointments')
        .select(`
          *,
          customers(name, phone),
          employees(name),
          services(name, price, duration_minutes)
        `)
        .gte('appointment_date', startOfDay.toISOString())
        .lt('appointment_date', endOfDay.toISOString())
        .eq('status', 'concluido')
        .order('appointment_date', { ascending: true });

      if (error) throw error;

      console.log('Agendamentos concluídos encontrados para hoje:', data?.length || 0);
      if (data && data.length > 0) {
        console.log('Primeiro agendamento concluído:', data[0]);
        console.log('Preços dos serviços:', data.map(apt => apt.services?.price));
      }

      const totalRevenue = data?.reduce((total, appointment) => {
        return total + (appointment.services?.price || 0);
      }, 0) || 0;

      setTodayRevenue(totalRevenue);
    } catch (error) {
      console.error('Error fetching today revenue:', error);
      setTodayRevenue(0);
    }
  };

  const fetchWeeklyRevenue = async () => {
    try {
      const today = getNowBR();
      const weekStart = new Date(today);
      weekStart.setDate(today.getDate() - today.getDay());
      
      const weeklyData = [];
      const dayNames = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
      const dayLabels = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];

      for (let i = 0; i < 7; i++) {
        const currentDay = new Date(weekStart);
        currentDay.setDate(weekStart.getDate() + i);
        const dayStr = currentDay.toISOString().split('T')[0];

        const { data, error } = await supabase
          .from('appointments')
          .select(`
            id,
            service_id,
            services!inner(price)
          `)
          .gte('appointment_date', dayStr + 'T00:00:00')
          .lt('appointment_date', dayStr + 'T23:59:59')
          .eq('status', 'concluido');

        if (error) throw error;

        const dayRevenue = data?.reduce((total, appointment) => {
          return total + (appointment.services?.price || 0);
        }, 0) || 0;

        weeklyData.push({
          day: dayNames[i],
          value: dayRevenue,
          label: dayLabels[i]
        });
      }

      setWeeklyRevenue(weeklyData);
    } catch (error) {
      console.error('Error fetching weekly revenue:', error);
      setWeeklyRevenue([
        { day: 'Dom', value: 0, label: 'Domingo' },
        { day: 'Seg', value: 0, label: 'Segunda' },
        { day: 'Ter', value: 0, label: 'Terça' },
        { day: 'Qua', value: 0, label: 'Quarta' },
        { day: 'Qui', value: 0, label: 'Quinta' },
        { day: 'Sex', value: 0, label: 'Sexta' },
        { day: 'Sáb', value: 0, label: 'Sábado' }
      ]);
    } finally {
      setRevenueLoading(false);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'confirmed':
        return <Badge className="bg-green-100 text-green-800 border-green-200">Confirmado</Badge>;
      case 'pending':
        return <Badge className="bg-yellow-100 text-yellow-800 border-yellow-200">Pendente</Badge>;
      case 'completed':
        return <Badge className="bg-blue-100 text-blue-800 border-blue-200">Concluído</Badge>;
      case 'cancelled':
        return <Badge className="bg-red-100 text-red-800 border-red-200">Cancelado</Badge>;
      default:
        return <Badge variant="secondary">{status}</Badge>;
    }
  };

  const getStockLevel = (current: number, min: number) => {
    const percentage = (current / min) * 100;
    if (percentage <= 30) return { level: 'CRÍTICO', color: 'bg-red-500' };
    if (percentage <= 50) return { level: 'BAIXO', color: 'bg-orange-500' };
    return { level: 'OK', color: 'bg-green-500' };
  };

  return (
    <DashboardLayout>
      <div className="mb-6 sm:mb-8">
        <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-2">Dashboard</h1>
        <p className="text-sm sm:text-base text-gray-600 capitalize">{currentDate}</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 mb-6 sm:mb-8">
        <Card className="bg-white border-0 shadow-sm">
          <CardContent className="p-4 sm:p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 mb-1">Agendamentos Hoje</p>
                <p className="text-2xl sm:text-3xl font-bold text-gray-900">{appointmentsCount}</p>
                <p className="text-sm text-gray-500 mt-1">{appointmentsCount} hoje</p>
              </div>
              <div className="w-10 h-10 sm:w-12 sm:h-12 bg-purple-100 rounded-lg flex items-center justify-center">
                <Calendar className="h-5 w-5 sm:h-6 sm:w-6 text-purple-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-white border-0 shadow-sm">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 mb-1">Faturamento Hoje</p>
                <p className="text-2xl sm:text-3xl font-bold text-gray-900">
                  {revenueLoading ? 'Carregando...' : `R$ ${todayRevenue.toFixed(2).replace('.', ',')}`}
                </p>
                <div className="flex items-center mt-1">
                  <ArrowUp className="h-4 w-4 text-green-500 mr-1" />
                  <p className="text-sm text-green-500">Baseado em agendamentos concluídos</p>
                </div>
              </div>
              <div className="w-10 h-10 sm:w-12 sm:h-12 bg-green-100 rounded-lg flex items-center justify-center">
                <DollarSign className="h-5 w-5 sm:h-6 sm:w-6 text-green-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-white border-0 shadow-sm">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 mb-1">Novos Clientes</p>
                <p className="text-2xl sm:text-3xl font-bold text-gray-900">
                  {clientsLoading ? 'Carregando...' : newClientsCount}
                </p>
                <p className="text-sm text-gray-500 mt-1">{newClientsCount} esta semana</p>
              </div>
              <div className="w-10 h-10 sm:w-12 sm:h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                <Users className="h-5 w-5 sm:h-6 sm:w-6 text-blue-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-white border-0 shadow-sm">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 mb-1">Total de Clientes</p>
                <p className="text-3xl font-bold text-gray-900">
                  {totalClientsLoading ? 'Carregando...' : totalClientsCount}
                </p>
                <p className="text-sm text-gray-500 mt-1">
                  {totalClientsLoading ? 'Carregando...' : `${totalClientsCount} cadastrados`}
                </p>
              </div>
              <div className="w-10 h-10 sm:w-12 sm:h-12 bg-orange-100 rounded-lg flex items-center justify-center">
                <User className="h-5 w-5 sm:h-6 sm:w-6 text-orange-600" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-8">
        <div className="lg:col-span-2 space-y-4 sm:space-y-6">
          <Card className="bg-white border-0 shadow-sm">
            <CardHeader className="pb-3 sm:pb-4">
              <CardTitle className="text-base sm:text-lg font-semibold text-gray-900 flex items-center">
                <Calendar className="h-4 w-4 sm:h-5 sm:w-5 mr-2 text-purple-600" />
                Agendamentos Hoje
              </CardTitle>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="text-center py-8 text-gray-500">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-600 mx-auto mb-4"></div>
                  <p>Carregando agendamentos...</p>
                </div>
              ) : todayAppointments.length === 0 ? (
                <div className="text-center py-6 sm:py-8 text-gray-500">
                  <Calendar className="h-10 w-10 sm:h-12 sm:w-12 mx-auto mb-3 sm:mb-4 text-gray-300" />
                  <p className="text-sm sm:text-base">Nenhum agendamento para hoje</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {todayAppointments.map((appointment) => (
                    <div key={appointment.id} className="flex items-center justify-between p-3 sm:p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between mb-2">
                          <h4 className="font-medium text-gray-900 text-sm sm:text-base truncate pr-2">{appointment.client_name}</h4>
                          <div className="flex-shrink-0">{getStatusBadge(appointment.status)}</div>
                        </div>
                        <p className="text-xs sm:text-sm text-gray-600 mb-1 truncate">{appointment.service_name}</p>
                        <div className="flex items-center text-xs sm:text-sm text-gray-500 flex-wrap">
                          <Clock className="h-3 w-3 sm:h-4 sm:w-4 mr-1 flex-shrink-0" />
                          <span className="mr-2">{formatTimeOnlyBR(appointment.appointment_date)}</span>
                          {appointment.employee_name && (
                            <>
                              <span className="mx-1 sm:mx-2 hidden sm:inline">•</span>
                              <User className="h-3 w-3 sm:h-4 sm:w-4 mr-1 flex-shrink-0" />
                              <span className="truncate">{appointment.employee_name}</span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="bg-white border-0 shadow-sm">
            <CardHeader className="pb-3 sm:pb-4">
              <CardTitle className="text-base sm:text-lg font-semibold text-gray-900 flex items-center">
                <BarChart3 className="h-4 w-4 sm:h-5 sm:w-5 mr-2 text-green-600" />
                Receita Semanal
              </CardTitle>
            </CardHeader>
            <CardContent>
              {revenueLoading ? (
                <div className="flex items-center justify-center h-48 sm:h-64">
                  <div className="text-center">
                    <div className="animate-spin rounded-full h-6 w-6 sm:h-8 sm:w-8 border-b-2 border-green-600 mx-auto mb-3 sm:mb-4"></div>
                    <p className="text-sm sm:text-base text-gray-500">Carregando dados da receita...</p>
                  </div>
                </div>
              ) : (
                <div className="h-48 sm:h-64 p-2 sm:p-4">
                  <div className="flex items-end justify-between h-full space-x-2">
                    {weeklyRevenue.map((data, index) => {
                      const height = maxRevenue > 0 ? (data.value / maxRevenue) * 100 : 0;
                      return (
                        <div key={data.day} className="flex flex-col items-center flex-1">
                          <div className="w-full flex flex-col items-center mb-2">
                            <div className="text-xs text-gray-600 mb-1">
                              R$ {data.value.toFixed(2).replace('.', ',')}
                            </div>
                            <div 
                              className="w-full bg-gradient-to-t from-green-500 to-green-400 rounded-t-sm transition-all duration-500 hover:from-green-600 hover:to-green-500"
                              style={{ height: `${height}%`, minHeight: '20px' }}
                            ></div>
                          </div>
                          <div className="text-xs font-medium text-gray-700">{data.day}</div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-4 sm:space-y-6">
          <Card className="bg-white border-0 shadow-sm">
            <CardHeader className="pb-3 sm:pb-4">
              <CardTitle className="text-base sm:text-lg font-semibold text-gray-900 flex items-center">
                <AlertTriangle className="h-4 w-4 sm:h-5 sm:w-5 mr-2 text-red-600" />
                Alertas de Estoque
              </CardTitle>
            </CardHeader>
            <CardContent>
              {stockLoading ? (
                <div className="text-center py-6 text-gray-500">
                  <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-red-600 mx-auto mb-3"></div>
                  <p className="text-sm">Carregando alertas...</p>
                </div>
              ) : stockAlerts.length === 0 ? (
                <div className="text-center py-6 text-gray-500">
                  <Package className="h-8 w-8 mx-auto mb-3 text-gray-300" />
                  <p className="text-sm">Nenhum alerta de estoque</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {stockAlerts.map((product) => {
                    const stockInfo = getStockLevel(product.current_stock, product.min_stock);
                    return (
                      <div key={product.id} className="flex items-center justify-between p-3 bg-red-50 rounded-lg border border-red-100">
                        <div className="flex-1 min-w-0">
                          <h4 className="font-medium text-gray-900 text-sm truncate">{product.name}</h4>
                          <p className="text-xs text-gray-600 mt-1">
                            Estoque: {product.current_stock} {product.unit}
                          </p>
                        </div>
                        <div className="flex-shrink-0 ml-3">
                          <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium text-white ${stockInfo.color}`}>
                            {stockInfo.level}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="bg-white border-0 shadow-sm">
            <CardHeader className="pb-3 sm:pb-4">
              <CardTitle className="text-base sm:text-lg font-semibold text-gray-900 flex items-center">
                <TrendingUp className="h-4 w-4 sm:h-5 sm:w-5 mr-2 text-blue-600" />
                Distribuição de Serviços
              </CardTitle>
            </CardHeader>
            <CardContent>
              {servicesLoading ? (
                <div className="text-center py-6 text-gray-500">
                  <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600 mx-auto mb-3"></div>
                  <p className="text-sm">Carregando dados...</p>
                </div>
              ) : servicesDistribution.length === 0 ? (
                <div className="text-center py-6 text-gray-500">
                  <BarChart3 className="h-8 w-8 mx-auto mb-3 text-gray-300" />
                  <p className="text-sm">Nenhum dado de serviços disponível</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {servicesDistribution.map((service, index) => (
                    <div key={index} className="flex items-center justify-between">
                      <div className="flex items-center flex-1 min-w-0">
                        <div 
                          className="w-3 h-3 rounded-full mr-3 flex-shrink-0" 
                          style={{ backgroundColor: service.color }}
                        ></div>
                        <span className="text-sm text-gray-700 truncate">{service.name}</span>
                      </div>
                      <span className="text-sm font-medium text-gray-900 ml-2">{service.value}%</span>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default Index;
