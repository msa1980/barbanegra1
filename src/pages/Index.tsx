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
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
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
  stock_quantity: number;
  min_stock_level: number;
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
  const [isAppointmentsDialogOpen, setIsAppointmentsDialogOpen] = useState(false);
  const [totalClientsLoading, setTotalClientsLoading] = useState(true);
  const [servicesDistribution, setServicesDistribution] = useState<{name: string, value: number, color: string}[]>([]);
  const [servicesLoading, setServicesLoading] = useState(true);
  const { toast } = useToast();

  const fetchTodayAppointments = async () => {
    try {
      const today = getNowBR().toISOString().split('T')[0];
      
      const { data, error } = await supabase
        .from('appointments')
        .select(`
          id,
          appointment_date,
          start_time,
          status,
          customers(name),
          employees(name),
          appointment_services(
            services(name)
          )
        `)
        .eq('appointment_date', today)
        .order('start_time', { ascending: true });

      if (error) throw error;

      const appointments = data?.map(appointment => ({
        ...appointment,
        client_name: appointment.customers?.name || 'Cliente não especificado',
        employee_name: appointment.employees?.name || 'Funcionário não especificado',
        service_name: appointment.appointment_services?.[0]?.services?.name || 'Serviço não especificado'
      })) || [];

      setTodayAppointments(appointments);
      setAppointmentsCount(appointments.length);
    } catch (error) {
      console.error('Error fetching appointments:', error);
      toast({
        title: "Erro",
        description: "Erro ao carregar agendamentos de hoje",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const fetchTodayRevenue = async () => {
    try {
      const today = getNowBR().toISOString().split('T')[0];
      
      const { data, error } = await supabase
        .from('appointments')
        .select(`
          appointment_services(
            services(price)
          )
        `)
        .eq('appointment_date', today)
        .eq('status', 'concluido');

      if (error) throw error;

      let total = 0;
      data?.forEach(appointment => {
        appointment.appointment_services?.forEach(appointmentService => {
          total += appointmentService.services?.price || 0;
        });
      });

      setTodayRevenue(total);
    } catch (error) {
      console.error('Error fetching today revenue:', error);
      setTodayRevenue(0);
    }
  };

  const fetchWeeklyRevenue = async () => {
    try {
      const today = getNowBR();
      const startOfWeek = new Date(today);
      startOfWeek.setDate(today.getDate() - today.getDay());
      
      const weekData = [];
      const dayNames = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
      
      for (let i = 0; i < 7; i++) {
        const currentDay = new Date(startOfWeek);
        currentDay.setDate(startOfWeek.getDate() + i);
        const dayStr = currentDay.toISOString().split('T')[0];
        
        const { data, error } = await supabase
          .from('appointments')
          .select(`
            appointment_services(
              services(price)
            )
          `)
          .eq('appointment_date', dayStr)
          .eq('status', 'concluido');

        if (error) throw error;

        let dayTotal = 0;
        data?.forEach(appointment => {
          appointment.appointment_services?.forEach(appointmentService => {
            dayTotal += appointmentService.services?.price || 0;
          });
        });

        weekData.push({
          day: dayNames[i],
          value: dayTotal,
          label: `${dayNames[i]}: R$ ${dayTotal.toFixed(2)}`
        });
      }
      
      setWeeklyRevenue(weekData);
    } catch (error) {
      console.error('Error fetching weekly revenue:', error);
      setWeeklyRevenue([]);
    } finally {
      setRevenueLoading(false);
    }
  };

  const fetchNewClients = async () => {
    try {
      const today = getNowBR();
      const thirtyDaysAgo = new Date(today);
      thirtyDaysAgo.setDate(today.getDate() - 30);
      
      const { data, error } = await supabase
        .from('customers')
        .select('id')
        .gte('created_at', thirtyDaysAgo.toISOString());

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
          appointment_services(
            services(name)
          )
        `)
        .eq('status', 'concluido');

      if (error) throw error;

      const serviceCounts: { [key: string]: number } = {};
      
      if (data) {
        data.forEach(appointment => {
          if (appointment.appointment_services) {
            appointment.appointment_services.forEach(appointmentService => {
              const serviceName = appointmentService.services?.name;
              if (serviceName) {
                serviceCounts[serviceName] = (serviceCounts[serviceName] || 0) + 1;
              }
            });
          }
        });
      }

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
        .select('*');

      if (error) throw error;
      
      // Filtrar produtos onde stock_quantity < min_stock_level
      const lowStockProducts = data?.filter(product => 
        product.stock_quantity < product.min_stock_level
      ) || [];
      
      setStockAlerts(lowStockProducts);
    } catch (error) {
      console.error('Error fetching stock alerts:', error);
      setStockAlerts([]);
    } finally {
      setStockLoading(false);
    }
  };

  useEffect(() => {
    fetchTodayAppointments();
    fetchTodayRevenue();
    fetchWeeklyRevenue();
    fetchNewClients();
    fetchTotalClients();
    fetchServicesDistribution();
    fetchStockAlerts();
  }, []);

  const maxWeeklyValue = Math.max(...weeklyRevenue.map(item => item.value));

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Cards de estatísticas principais */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Agendamentos Hoje</CardTitle>
              <Calendar className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{loading ? "..." : appointmentsCount}</div>
              <p className="text-xs text-muted-foreground">
                {appointmentsCount > 0 ? "agendamentos para hoje" : "Nenhum agendamento hoje"}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Receita Hoje</CardTitle>
              <DollarSign className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {revenueLoading ? "..." : `R$ ${todayRevenue.toFixed(2)}`}
              </div>
              <p className="text-xs text-muted-foreground">
                Receita de serviços concluídos
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Novos Clientes</CardTitle>
              <User className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {clientsLoading ? "..." : newClientsCount}
              </div>
              <p className="text-xs text-muted-foreground">
                Últimos 30 dias
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total de Clientes</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {totalClientsLoading ? "..." : totalClientsCount}
              </div>
              <p className="text-xs text-muted-foreground">
                Clientes cadastrados
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Gráficos e informações adicionais */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
          <Card className="col-span-4">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="h-5 w-5" />
                Receita Semanal
              </CardTitle>
            </CardHeader>
            <CardContent>
              {revenueLoading ? (
                <div className="flex items-center justify-center h-32">
                  <div className="text-muted-foreground">Carregando...</div>
                </div>
              ) : (
                <div className="space-y-3">
                  {weeklyRevenue.map((item, index) => (
                    <div key={index} className="flex items-center space-x-3">
                      <div className="w-12 text-sm font-medium text-muted-foreground">
                        {item.day}
                      </div>
                      <div className="flex-1">
                        <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
                          <div 
                            className="h-full bg-blue-500 transition-all duration-300"
                            style={{ 
                              width: maxWeeklyValue > 0 ? `${(item.value / maxWeeklyValue) * 100}%` : '0%' 
                            }}
                          />
                        </div>
                      </div>
                      <div className="w-20 text-sm font-medium text-right">
                        R$ {item.value.toFixed(2)}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="col-span-3">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BarChart3 className="h-5 w-5" />
                Distribuição de Serviços
              </CardTitle>
            </CardHeader>
            <CardContent>
              {servicesLoading ? (
                <div className="flex items-center justify-center h-32">
                  <div className="text-muted-foreground">Carregando...</div>
                </div>
              ) : servicesDistribution.length === 0 ? (
                <div className="flex items-center justify-center h-32">
                  <div className="text-muted-foreground">Nenhum dado disponível</div>
                </div>
              ) : (
                <div className="space-y-3">
                  {servicesDistribution.map((service, index) => (
                    <div key={index} className="flex items-center space-x-3">
                      <div 
                        className="w-3 h-3 rounded-full"
                        style={{ backgroundColor: service.color }}
                      />
                      <div className="flex-1 text-sm text-gray-600 truncate">
                        {service.name}
                      </div>
                      <span className="text-sm font-medium text-gray-900 ml-2">{service.value}%</span>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Agendamentos de hoje e alertas de estoque */}
        <div className="grid gap-4 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Clock className="h-5 w-5" />
                Agendamentos de Hoje
              </CardTitle>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="space-y-2">
                  <div className="h-4 bg-gray-200 rounded animate-pulse" />
                  <div className="h-4 bg-gray-200 rounded animate-pulse" />
                  <div className="h-4 bg-gray-200 rounded animate-pulse" />
                </div>
              ) : todayAppointments.length === 0 ? (
                <p className="text-muted-foreground">Nenhum agendamento para hoje</p>
              ) : (
                <div className="space-y-3">
                  {todayAppointments.slice(0, 5).map((appointment) => (
                    <div key={appointment.id} className="flex items-center justify-between p-2 rounded-lg border">
                      <div>
                        <p className="font-medium">{appointment.client_name}</p>
                        <p className="text-sm text-muted-foreground">{appointment.service_name}</p>
                        {appointment.employee_name && (
                          <p className="text-xs text-muted-foreground">com {appointment.employee_name}</p>
                        )}
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-medium">
                          {appointment.start_time.slice(0, 5)}
                        </p>
                        <Badge 
                          variant={appointment.status === 'confirmado' ? 'default' : 
                                 appointment.status === 'concluido' ? 'secondary' : 'outline'}
                        >
                          {appointment.status}
                        </Badge>
                      </div>
                    </div>
                  ))}
                  {todayAppointments.length > 5 && (
                    <Dialog open={isAppointmentsDialogOpen} onOpenChange={setIsAppointmentsDialogOpen}>
                      <DialogTrigger asChild>
                        <p className="text-sm text-muted-foreground text-center cursor-pointer hover:text-primary transition-colors">
                          +{todayAppointments.length - 5} agendamentos
                        </p>
                      </DialogTrigger>
                      <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
                        <DialogHeader>
                          <DialogTitle>Todos os Agendamentos de Hoje</DialogTitle>
                        </DialogHeader>
                        <div className="space-y-3 mt-4">
                          {todayAppointments.map((appointment) => (
                            <div key={appointment.id} className="flex items-center justify-between p-3 rounded-lg border">
                              <div>
                                <p className="font-medium">{appointment.client_name}</p>
                                <p className="text-sm text-muted-foreground">{appointment.service_name}</p>
                                {appointment.employee_name && (
                                  <p className="text-xs text-muted-foreground">com {appointment.employee_name}</p>
                                )}
                              </div>
                              <div className="text-right">
                                <p className="text-sm font-medium">
                                  {appointment.start_time.slice(0, 5)}
                                </p>
                                <Badge 
                                  variant={appointment.status === 'confirmado' ? 'default' : 
                                         appointment.status === 'concluido' ? 'secondary' : 'outline'}
                                >
                                  {appointment.status}
                                </Badge>
                              </div>
                            </div>
                          ))}
                        </div>
                      </DialogContent>
                    </Dialog>
                  )}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <AlertTriangle className="h-5 w-5 text-orange-500" />
                Alertas de Estoque
              </CardTitle>
            </CardHeader>
            <CardContent>
              {stockLoading ? (
                <div className="space-y-2">
                  <div className="h-4 bg-gray-200 rounded animate-pulse" />
                  <div className="h-4 bg-gray-200 rounded animate-pulse" />
                  <div className="h-4 bg-gray-200 rounded animate-pulse" />
                </div>
              ) : stockAlerts.length === 0 ? (
                <p className="text-muted-foreground">Nenhum alerta de estoque</p>
              ) : (
                <div className="space-y-3">
                  {stockAlerts.slice(0, 5).map((product) => (
                    <div key={product.id} className="flex items-center justify-between p-2 rounded-lg border border-orange-200 bg-orange-50">
                      <div>
                        <p className="font-medium">{product.name}</p>
                        <p className="text-sm text-muted-foreground">
                          Estoque atual: {product.stock_quantity}
                        </p>
                      </div>
                      <div className="text-right">
                        <Badge variant="outline" className="border-orange-500 text-orange-700">
                          Baixo
                        </Badge>
                        <p className="text-xs text-muted-foreground mt-1">
                          Mín: {product.min_stock_level}
                        </p>
                      </div>
                    </div>
                  ))}
                  {stockAlerts.length > 5 && (
                    <p className="text-sm text-muted-foreground text-center">
                      +{stockAlerts.length - 5} produtos em baixo estoque
                    </p>
                  )}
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
