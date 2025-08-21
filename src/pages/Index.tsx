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
  const { toast } = useToast();

  // Mock data for charts - in a real app, this would come from Supabase
  const weeklyRevenue = [
    { day: 'Seg', value: 850, label: 'Segunda' },
    { day: 'Ter', value: 1200, label: 'Terça' },
    { day: 'Qua', value: 950, label: 'Quarta' },
    { day: 'Qui', value: 1400, label: 'Quinta' },
    { day: 'Sex', value: 1800, label: 'Sexta' },
    { day: 'Sáb', value: 2200, label: 'Sábado' },
    { day: 'Dom', value: 1100, label: 'Domingo' }
  ];

  const servicesDistribution = [
    { name: 'Corte', value: 35, color: '#8B5CF6' },
    { name: 'Coloração', value: 25, color: '#06B6D4' },
    { name: 'Manicure', value: 20, color: '#10B981' },
    { name: 'Outros', value: 20, color: '#F59E0B' }
  ];

  const maxRevenue = Math.max(...weeklyRevenue.map(d => d.value));

  const currentDate = new Date().toLocaleDateString('pt-BR', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });



  useEffect(() => {
    fetchTodayAppointments();
    fetchStockAlerts();
  }, []);

  const fetchTodayAppointments = async () => {
    try {
      const today = new Date().toISOString().split('T')[0];
      
      const { data, error } = await supabase
        .from('appointments')
        .select(`
          id,
          appointment_date,
          status,
          customers(name),
          employees(name),
          services(name)
        `)
        .gte('appointment_date', today + 'T00:00:00')
        .lt('appointment_date', today + 'T23:59:59')
        .order('appointment_date', { ascending: true });

      if (error) throw error;
      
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
    } finally {
      setLoading(false);
    }
  };

  const fetchStockAlerts = async () => {
    try {
      // First, check if products table exists, if not create some sample data
      const { data: existingProducts, error: checkError } = await supabase
        .from('products')
        .select('*')
        .limit(1);

      if (checkError && checkError.code === '42P01') {
        // Table doesn't exist, we'll use mock data for now
        const mockAlerts = [
          { id: '1', name: 'Base Coat', current_stock: 3, min_stock: 10, unit: 'unidades' },
          { id: '2', name: 'Cera Depilatória', current_stock: 5, min_stock: 15, unit: 'unidades' },
        ];
        setStockAlerts(mockAlerts);
      } else {
        // Table exists, fetch real data
        const { data, error } = await supabase
          .from('products')
          .select('*')
          .order('current_stock', { ascending: true });

        if (error) throw error;
        
        // Filter products where current_stock < min_stock
        const lowStockProducts = data?.filter(product => 
          product.current_stock < product.min_stock
        ) || [];
        
        setStockAlerts(lowStockProducts);
      }
    } catch (error) {
      console.error('Error fetching stock alerts:', error);
      // Fallback to mock data
      const mockAlerts = [
        { id: '1', name: 'Base Coat', current_stock: 3, min_stock: 10, unit: 'unidades' },
        { id: '2', name: 'Cera Depilatória', current_stock: 5, min_stock: 15, unit: 'unidades' },
      ];
      setStockAlerts(mockAlerts);
    } finally {
      setStockLoading(false);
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
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Dashboard</h1>
        <p className="text-gray-600 capitalize">{currentDate}</p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <Card className="bg-white border-0 shadow-sm">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 mb-1">Agendamentos Hoje</p>
                <p className="text-3xl font-bold text-gray-900">{appointmentsCount}</p>
                <p className="text-sm text-gray-500 mt-1">{appointmentsCount} hoje</p>
              </div>
              <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center">
                <Calendar className="h-6 w-6 text-purple-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-white border-0 shadow-sm">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 mb-1">Faturamento Hoje</p>
                <p className="text-3xl font-bold text-gray-900">R$ 1.500</p>
                <div className="flex items-center mt-1">
                  <ArrowUp className="h-4 w-4 text-green-500 mr-1" />
                  <p className="text-sm text-green-500">+8% hoje</p>
                </div>
              </div>
              <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                <DollarSign className="h-6 w-6 text-green-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-white border-0 shadow-sm">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 mb-1">Novos Clientes</p>
                <p className="text-3xl font-bold text-gray-900">4</p>
                <p className="text-sm text-gray-500 mt-1">4 esta semana</p>
              </div>
              <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                <Users className="h-6 w-6 text-blue-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-white border-0 shadow-sm">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 mb-1">Total de Clientes</p>
                <p className="text-3xl font-bold text-gray-900">4</p>
                <p className="text-sm text-gray-500 mt-1">4 cadastrados</p>
              </div>
              <div className="w-12 h-12 bg-orange-100 rounded-lg flex items-center justify-center">
                <User className="h-6 w-6 text-orange-600" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column - Appointments */}
        <div className="lg:col-span-2 space-y-6">
          {/* Today's Appointments */}
          <Card className="bg-white border-0 shadow-sm">
            <CardHeader className="pb-4">
              <CardTitle className="text-lg font-semibold text-gray-900 flex items-center">
                <Calendar className="h-5 w-5 mr-2 text-purple-600" />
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
                <div className="text-center py-8 text-gray-500">
                  <Calendar className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                  <p>Nenhum agendamento para hoje</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {todayAppointments.map((appointment) => (
                    <div key={appointment.id} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors">
                      <div className="flex-1">
                        <div className="flex items-center justify-between mb-2">
                          <h4 className="font-medium text-gray-900">{appointment.client_name}</h4>
                          {getStatusBadge(appointment.status)}
                        </div>
                        <p className="text-sm text-gray-600 mb-1">{appointment.service_name}</p>
                        <div className="flex items-center text-sm text-gray-500">
                          <Clock className="h-4 w-4 mr-1" />
                          <span>{appointment.appointment_time}</span>
                          {appointment.employee_name && (
                            <>
                              <span className="mx-2">•</span>
                              <User className="h-4 w-4 mr-1" />
                              <span>{appointment.employee_name}</span>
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

          {/* Weekly Revenue Chart */}
          <Card className="bg-white border-0 shadow-sm">
            <CardHeader className="pb-4">
              <CardTitle className="text-lg font-semibold text-gray-900 flex items-center">
                <BarChart3 className="h-5 w-5 mr-2 text-green-600" />
                Receita Semanal
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-64 p-4">
                <div className="flex items-end justify-between h-full space-x-2">
                  {weeklyRevenue.map((data, index) => {
                    const height = (data.value / maxRevenue) * 100;
                    return (
                      <div key={data.day} className="flex flex-col items-center flex-1">
                        <div className="w-full flex flex-col items-center mb-2">
                          <div className="text-xs text-gray-600 mb-1">
                            R$ {data.value.toLocaleString('pt-BR')}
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
            </CardContent>
          </Card>
        </div>

        {/* Right Column - Alerts & Services */}
        <div className="space-y-6">
          {/* Stock Alerts */}
          <Card className="bg-white border-0 shadow-sm">
            <CardHeader className="pb-4">
              <CardTitle className="text-lg font-semibold text-gray-900 flex items-center">
                <AlertTriangle className="h-5 w-5 mr-2 text-red-600" />
                Alertas de Estoque
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {stockLoading ? (
                <div className="text-center py-4 text-gray-500">
                  <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-red-600 mx-auto mb-2"></div>
                  <p className="text-sm">Carregando alertas...</p>
                </div>
              ) : stockAlerts.length === 0 ? (
                <div className="text-center py-4 text-gray-500">
                  <Package className="h-8 w-8 mx-auto mb-2 text-gray-300" />
                  <p className="text-sm">Nenhum alerta de estoque</p>
                </div>
              ) : (
                stockAlerts.map((product) => {
                  const stockInfo = getStockLevel(product.current_stock, product.min_stock);
                  return (
                    <div key={product.id} className="flex items-center justify-between p-3 bg-red-50 rounded-lg hover:bg-red-100 transition-colors">
                      <div className="flex items-center">
                        <div className="flex items-center mr-3">
                          <div className={`w-3 h-3 rounded-full ${stockInfo.color} mr-2`}></div>
                          <Package className="h-4 w-4 text-red-600" />
                        </div>
                        <div>
                          <span className="text-sm font-medium text-gray-900 block">{product.name}</span>
                          <span className="text-xs text-gray-500">{product.current_stock} {product.unit} restantes</span>
                        </div>
                      </div>
                      <div className="text-right">
                        <Badge variant="destructive" className="text-xs mb-1">
                          {stockInfo.level}
                        </Badge>
                        <p className="text-xs text-gray-500">Min: {product.min_stock}</p>
                      </div>
                    </div>
                  );
                })
              )}
            </CardContent>
          </Card>

          {/* Services Distribution */}
          <Card className="bg-white border-0 shadow-sm">
            <CardHeader className="pb-4">
              <CardTitle className="text-lg font-semibold text-gray-900 flex items-center">
                <TrendingUp className="h-5 w-5 mr-2 text-blue-600" />
                Distribuição de Serviços
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-48 flex items-center justify-center">
                <div className="relative w-32 h-32">
                  <svg className="w-32 h-32 transform -rotate-90" viewBox="0 0 36 36">
                    <path
                      d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                      fill="none"
                      stroke="#E5E7EB"
                      strokeWidth="2"
                    />
                    {/* Corte - 35% */}
                    <path
                      d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                      fill="none"
                      stroke="#8B5CF6"
                      strokeWidth="2"
                      strokeDasharray="35, 65"
                      strokeDashoffset="0"
                    />
                    {/* Coloração - 25% */}
                    <path
                      d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                      fill="none"
                      stroke="#06B6D4"
                      strokeWidth="2"
                      strokeDasharray="25, 75"
                      strokeDashoffset="-35"
                    />
                    {/* Manicure - 20% */}
                    <path
                      d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                      fill="none"
                      stroke="#10B981"
                      strokeWidth="2"
                      strokeDasharray="20, 80"
                      strokeDashoffset="-60"
                    />
                    {/* Outros - 20% */}
                    <path
                      d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                      fill="none"
                      stroke="#F59E0B"
                      strokeWidth="2"
                      strokeDasharray="20, 80"
                      strokeDashoffset="-80"
                    />
                  </svg>
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="text-center">
                      <div className="text-lg font-bold text-gray-900">100%</div>
                      <div className="text-xs text-gray-500">Serviços</div>
                    </div>
                  </div>
                </div>
                <div className="ml-6 space-y-2">
                  {servicesDistribution.map((service, index) => (
                    <div key={index} className="flex items-center">
                      <div 
                        className="w-3 h-3 rounded-full mr-2" 
                        style={{ backgroundColor: service.color }}
                      ></div>
                      <span className="text-sm text-gray-700">{service.name}</span>
                      <span className="text-sm text-gray-500 ml-auto">{service.value}%</span>
                    </div>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default Index;
