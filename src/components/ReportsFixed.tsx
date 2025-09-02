import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line } from 'recharts';
import { TrendingUp, TrendingDown, Users, Calendar, RefreshCw } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

interface RevenueData {
  period: string;
  revenue: number;
  appointments: number;
}

interface AppointmentStats {
  total: number;
  completed: number;
  cancelled: number;
  noShow: number;
  completionRate: number;
  averageDuration: number;
}

interface CustomerStats {
  total: number;
  new: number;
  returning: number;
  retention: number;
  averageSpend: number;
}

const ReportsFixed = () => {
  const [period, setPeriod] = useState('30');
  const [loading, setLoading] = useState(false);
  const [totalRevenue, setTotalRevenue] = useState(0);
  const [revenueData, setRevenueData] = useState<RevenueData[]>([]);
  const [weeklyRevenueData, setWeeklyRevenueData] = useState<RevenueData[]>([]);
  const [appointmentStats, setAppointmentStats] = useState<AppointmentStats>({
    total: 0,
    completed: 0,
    cancelled: 0,
    noShow: 0,
    completionRate: 0,
    averageDuration: 0
  });
  const [customerStats, setCustomerStats] = useState<CustomerStats>({
    total: 0,
    new: 0,
    returning: 0,
    retention: 0,
    averageSpend: 0
  });
  
  const { toast } = useToast();

  const getDateRange = () => {
    const end = new Date().toISOString().split('T')[0];
    const start = new Date();
    start.setDate(start.getDate() - parseInt(period));
    return {
      start: start.toISOString().split('T')[0],
      end
    };
  };

  const fetchRevenueData = async () => {
    try {
      console.log('🔍 Buscando dados de receita...');
      const { start, end } = getDateRange();
      console.log('📅 Período:', start, 'até', end);
      
      const { data, error } = await supabase
        .from('appointments')
        .select(`
          appointment_date,
          total_price,
          appointment_services(
            services(price)
          )
        `)
        .gte('appointment_date', start)
        .lte('appointment_date', end)
        .eq('status', 'concluido');

      if (error) {
        console.error('❌ Erro na query de receita:', error);
        throw error;
      }

      console.log('✅ Dados de receita encontrados:', data?.length || 0, 'agendamentos');

      // Agrupar por semana
      const weeklyData: { [key: string]: { revenue: number; appointments: number } } = {};
      let total = 0;

      data?.forEach(appointment => {
        const date = new Date(appointment.appointment_date);
        const weekStart = new Date(date);
        weekStart.setDate(date.getDate() - date.getDay()); // Início da semana (domingo)
        const weekKey = weekStart.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
        
        if (!weeklyData[weekKey]) {
          weeklyData[weekKey] = { revenue: 0, appointments: 0 };
        }
        
        weeklyData[weekKey].appointments += 1;
        
        // Usar total_price se disponível, senão somar preços dos serviços
        let appointmentRevenue = appointment.total_price || 0;
        
        if (!appointmentRevenue && appointment.appointment_services) {
          appointment.appointment_services.forEach((appointmentService: any) => {
            appointmentRevenue += appointmentService.services?.price || 0;
          });
        }
        
        weeklyData[weekKey].revenue += appointmentRevenue;
        total += appointmentRevenue;
      });

      const revenueArray = Object.entries(weeklyData)
        .map(([period, data]) => ({
          period,
          revenue: data.revenue,
          appointments: data.appointments
        }))
        .sort((a, b) => {
          const [dayA, monthA] = a.period.split('/');
          const [dayB, monthB] = b.period.split('/');
          const dateA = new Date(2024, parseInt(monthA) - 1, parseInt(dayA));
          const dateB = new Date(2024, parseInt(monthB) - 1, parseInt(dayB));
          return dateA.getTime() - dateB.getTime();
        });

      console.log('💰 Receita total calculada:', total);
      console.log('📊 Dados semanais:', revenueArray);

      setRevenueData(revenueArray);
      setWeeklyRevenueData(revenueArray);
      setTotalRevenue(total);
    } catch (error) {
      console.error('❌ Erro ao buscar dados de receita:', error);
      toast({
        title: "Erro ao carregar receita",
        description: "Não foi possível carregar os dados de receita.",
        variant: "destructive"
      });
    }
  };

  const fetchAppointmentStats = async () => {
    try {
      console.log('🔍 Buscando estatísticas de agendamentos...');
      const { start, end } = getDateRange();
      
      const { data, error } = await supabase
        .from('appointments')
        .select('status, start_time, end_time, appointment_date')
        .gte('appointment_date', start)
        .lte('appointment_date', end);

      if (error) {
        console.error('❌ Erro na query de agendamentos:', error);
        throw error;
      }

      console.log('✅ Agendamentos encontrados:', data?.length || 0);

      const total = data?.length || 0;
      const completed = data?.filter(a => a.status === 'concluido').length || 0;
      const cancelled = data?.filter(a => a.status === 'cancelado').length || 0;
      const noShow = data?.filter(a => a.status === 'nao_compareceu').length || 0;
      const completionRate = total > 0 ? (completed / total) * 100 : 0;
      
      // Calcular duração média
      const completedAppointments = data?.filter(a => a.status === 'concluido' && a.start_time && a.end_time) || [];
      let totalDuration = 0;
      
      completedAppointments.forEach(appointment => {
        const start = new Date(`2000-01-01T${appointment.start_time}`);
        const end = new Date(`2000-01-01T${appointment.end_time}`);
        const duration = (end.getTime() - start.getTime()) / (1000 * 60); // em minutos
        totalDuration += duration;
      });
      
      const averageDuration = completedAppointments.length > 0 ? totalDuration / completedAppointments.length : 0;

      const stats = {
        total,
        completed,
        cancelled,
        noShow,
        completionRate: Math.round(completionRate * 10) / 10,
        averageDuration: Math.round(averageDuration)
      };

      console.log('📊 Estatísticas calculadas:', stats);
      setAppointmentStats(stats);
    } catch (error) {
      console.error('❌ Erro ao buscar estatísticas de agendamentos:', error);
      toast({
        title: "Erro ao carregar estatísticas",
        description: "Não foi possível carregar as estatísticas de agendamentos.",
        variant: "destructive"
      });
    }
  };

  const fetchCustomerStats = async () => {
    try {
      console.log('🔍 Buscando estatísticas de clientes...');
      const { start, end } = getDateRange();
      
      // Total de clientes
      const { data: allCustomers, error: customersError } = await supabase
        .from('customers')
        .select('id, created_at');

      if (customersError) {
        console.error('❌ Erro na query de clientes:', customersError);
        throw customersError;
      }

      const total = allCustomers?.length || 0;
      const newCustomers = allCustomers?.filter(customer => {
        const createdDate = new Date(customer.created_at).toISOString().split('T')[0];
        return createdDate >= start && createdDate <= end;
      }).length || 0;
      
      const returning = total - newCustomers;
      const retention = total > 0 ? (returning / total) * 100 : 0;

      // Gasto médio por cliente
      const { data: revenueData, error: revenueError } = await supabase
        .from('appointments')
        .select(`
          customer_id,
          total_price,
          appointment_services(
            services(price)
          )
        `)
        .gte('appointment_date', start)
        .lte('appointment_date', end)
        .eq('status', 'concluido');

      if (revenueError) {
        console.error('❌ Erro na query de receita por cliente:', revenueError);
        throw revenueError;
      }

      const customerSpending: { [key: string]: number } = {};
      
      revenueData?.forEach(appointment => {
        if (!customerSpending[appointment.customer_id]) {
          customerSpending[appointment.customer_id] = 0;
        }
        
        let appointmentRevenue = appointment.total_price || 0;
        
        if (!appointmentRevenue && appointment.appointment_services) {
          appointment.appointment_services.forEach((appointmentService: any) => {
            appointmentRevenue += appointmentService.services?.price || 0;
          });
        }
        
        customerSpending[appointment.customer_id] += appointmentRevenue;
      });

      const totalSpending = Object.values(customerSpending).reduce((sum, spending) => sum + spending, 0);
      const activeCustomers = Object.keys(customerSpending).length;
      const averageSpend = activeCustomers > 0 ? totalSpending / activeCustomers : 0;

      const stats = {
        total,
        new: newCustomers,
        returning,
        retention: Math.round(retention * 10) / 10,
        averageSpend: Math.round(averageSpend * 100) / 100
      };

      console.log('👥 Estatísticas de clientes:', stats);
      setCustomerStats(stats);
    } catch (error) {
      console.error('❌ Erro ao buscar estatísticas de clientes:', error);
      toast({
        title: "Erro ao carregar clientes",
        description: "Não foi possível carregar as estatísticas de clientes.",
        variant: "destructive"
      });
    }
  };

  const fetchAllData = async () => {
    setLoading(true);
    console.log('🚀 Iniciando carregamento de todos os dados...');
    
    try {
      await Promise.all([
        fetchRevenueData(),
        fetchAppointmentStats(),
        fetchCustomerStats()
      ]);
      
      console.log('✅ Todos os dados carregados com sucesso!');
      toast({
        title: "Dados atualizados",
        description: "Relatórios carregados com sucesso."
      });
    } catch (error) {
      console.error('❌ Erro ao carregar dados:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAllData();
  }, [period]);

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(value);
  };

  return (
    <div className="space-y-6 p-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">Relatórios Corrigidos</h1>
        <div className="flex gap-4 items-center">
          <Select value={period} onValueChange={setPeriod}>
            <SelectTrigger className="w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="7">Últimos 7 dias</SelectItem>
              <SelectItem value="30">Últimos 30 dias</SelectItem>
              <SelectItem value="90">Últimos 90 dias</SelectItem>
            </SelectContent>
          </Select>
          <Button onClick={fetchAllData} disabled={loading}>
            <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
            Atualizar
          </Button>
        </div>
      </div>

      {/* Cards de Estatísticas */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Receita Total</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatCurrency(totalRevenue)}</div>
            <p className="text-xs text-muted-foreground">
              Últimos {period} dias
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Agendamentos</CardTitle>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{appointmentStats.total}</div>
            <p className="text-xs text-muted-foreground">
              {appointmentStats.completed} concluídos
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Taxa de Conclusão</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{appointmentStats.completionRate}%</div>
            <p className="text-xs text-muted-foreground">
              {appointmentStats.completed} de {appointmentStats.total}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Novos Clientes</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{customerStats.new}</div>
            <p className="text-xs text-muted-foreground">
              Total: {customerStats.total}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Gráfico de Evolução Semanal */}
      <Card>
        <CardHeader>
          <CardTitle>Evolução Semanal da Receita</CardTitle>
          <CardDescription>
            Receita por semana nos últimos {period} dias
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={weeklyRevenueData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="period" />
                <YAxis />
                <Tooltip 
                  formatter={(value: number) => [formatCurrency(value), 'Receita']}
                  labelFormatter={(label) => `Semana: ${label}`}
                />
                <Line 
                  type="monotone" 
                  dataKey="revenue" 
                  stroke="#8884d8" 
                  strokeWidth={2}
                  dot={{ fill: '#8884d8' }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      {/* Estatísticas Detalhadas */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Estatísticas de Agendamentos</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex justify-between">
              <span>Total de Agendamentos:</span>
              <span className="font-bold">{appointmentStats.total}</span>
            </div>
            <div className="flex justify-between">
              <span>Concluídos:</span>
              <span className="font-bold text-green-600">{appointmentStats.completed}</span>
            </div>
            <div className="flex justify-between">
              <span>Cancelados:</span>
              <span className="font-bold text-red-600">{appointmentStats.cancelled}</span>
            </div>
            <div className="flex justify-between">
              <span>Não Compareceram:</span>
              <span className="font-bold text-orange-600">{appointmentStats.noShow}</span>
            </div>
            <div className="flex justify-between">
              <span>Duração Média:</span>
              <span className="font-bold">{appointmentStats.averageDuration} min</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Estatísticas de Clientes</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex justify-between">
              <span>Total de Clientes:</span>
              <span className="font-bold">{customerStats.total}</span>
            </div>
            <div className="flex justify-between">
              <span>Novos Clientes:</span>
              <span className="font-bold text-blue-600">{customerStats.new}</span>
            </div>
            <div className="flex justify-between">
              <span>Clientes Recorrentes:</span>
              <span className="font-bold text-purple-600">{customerStats.returning}</span>
            </div>
            <div className="flex justify-between">
              <span>Taxa de Retenção:</span>
              <span className="font-bold">{customerStats.retention}%</span>
            </div>
            <div className="flex justify-between">
              <span>Gasto Médio:</span>
              <span className="font-bold">{formatCurrency(customerStats.averageSpend)}</span>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default ReportsFixed;