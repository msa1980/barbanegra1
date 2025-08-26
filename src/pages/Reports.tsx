import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line, PieChart, Pie, Cell } from 'recharts';
import { TrendingUp, TrendingDown, Users, Calendar, Download, FileText, BarChart3, Award } from 'lucide-react';
import DashboardLayout from '@/components/DashboardLayout';
import { useToast } from '@/hooks/use-toast';
import { formatDateOnlyBR, formatDateBR } from '@/lib/dateUtils';

const ReportsPage = () => {
  const { toast } = useToast();
  const [selectedPeriod, setSelectedPeriod] = useState('30');
  const [selectedService, setSelectedService] = useState('all');
  const [loading, setLoading] = useState(true);
  
  // Estados para dados reais
  const [revenueData, setRevenueData] = useState<any[]>([]);
  const [weeklyRevenueData, setWeeklyRevenueData] = useState<any[]>([]);
  const [topServices, setTopServices] = useState<any[]>([]);
  const [topEmployees, setTopEmployees] = useState<any[]>([]);
  const [appointmentStats, setAppointmentStats] = useState({
    total: 0,
    completed: 0,
    cancelled: 0,
    noShow: 0,
    completionRate: 0,
    averageDuration: 0
  });
  const [customerStats, setCustomerStats] = useState({
    total: 0,
    new: 0,
    returning: 0,
    retention: 0,
    averageSpend: 0
  });
  const [totalRevenue, setTotalRevenue] = useState(0);

  useEffect(() => {
    fetchReportsData();
  }, [selectedPeriod]);

  const fetchReportsData = async () => {
    setLoading(true);
    try {
      await Promise.all([
        fetchRevenueData(),
        fetchWeeklyRevenueData(),
        fetchAppointmentStats(),
        fetchCustomerStats(),
        fetchTopServices(),
        fetchTopEmployees()
      ]);
    } catch (error) {
      console.error('Error fetching reports data:', error);
      toast({
        title: "Erro",
        description: "Erro ao carregar dados dos relatórios",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const getDateRange = () => {
    const today = new Date();
    const days = parseInt(selectedPeriod);
    const startDate = new Date(today);
    startDate.setDate(today.getDate() - days);
    return {
      start: startDate.toISOString().split('T')[0],
      end: today.toISOString().split('T')[0]
    };
  };

  const fetchRevenueData = async () => {
    try {
      const { start, end } = getDateRange();
      
      const { data, error } = await supabase
        .from('appointments')
        .select(`
          appointment_date,
          appointment_services(
            services(price)
          )
        `)
        .gte('appointment_date', start)
        .lte('appointment_date', end)
        .eq('status', 'concluido');

      if (error) throw error;

      // Agrupar por mês
      const monthlyData: { [key: string]: { revenue: number; appointments: number } } = {};
      let total = 0;

      data?.forEach(appointment => {
        const date = new Date(appointment.appointment_date);
        const monthKey = date.toLocaleDateString('pt-BR', { month: 'short' });
        
        if (!monthlyData[monthKey]) {
          monthlyData[monthKey] = { revenue: 0, appointments: 0 };
        }
        
        monthlyData[monthKey].appointments += 1;
        
        appointment.appointment_services?.forEach(appointmentService => {
          const price = appointmentService.services?.price || 0;
          monthlyData[monthKey].revenue += price;
          total += price;
        });
      });

      const revenueArray = Object.entries(monthlyData).map(([period, data]) => ({
        period,
        revenue: data.revenue,
        appointments: data.appointments
      }));

      setRevenueData(revenueArray);
      setTotalRevenue(total);
    } catch (error) {
      console.error('Error fetching revenue data:', error);
    }
  };

  const fetchWeeklyRevenueData = async () => {
    try {
      const today = new Date();
      const startDate = new Date(today);
      startDate.setDate(today.getDate() - 42); // Últimas 6 semanas
      
      const { data, error } = await supabase
        .from('appointments')
        .select(`
          appointment_date,
          appointment_services(
            services(price)
          )
        `)
        .gte('appointment_date', startDate.toISOString().split('T')[0])
        .lte('appointment_date', today.toISOString().split('T')[0])
        .eq('status', 'concluido');

      if (error) throw error;

      // Agrupar por semana
      const weeklyData: { [key: string]: { revenue: number; appointments: number } } = {};
      
      data?.forEach(appointment => {
        const date = new Date(appointment.appointment_date);
        const weekStart = new Date(date);
        weekStart.setDate(date.getDate() - date.getDay()); // Início da semana (domingo)
        const weekKey = weekStart.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
        
        if (!weeklyData[weekKey]) {
          weeklyData[weekKey] = { revenue: 0, appointments: 0 };
        }
        
        weeklyData[weekKey].appointments += 1;
        
        appointment.appointment_services?.forEach(appointmentService => {
          const price = appointmentService.services?.price || 0;
          weeklyData[weekKey].revenue += price;
        });
      });

      const weeklyArray = Object.entries(weeklyData)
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

      setWeeklyRevenueData(weeklyArray);
    } catch (error) {
      console.error('Error fetching weekly revenue data:', error);
    }
  };

  const fetchAppointmentStats = async () => {
    try {
      const { start, end } = getDateRange();
      
      const { data, error } = await supabase
        .from('appointments')
        .select('status, start_time, end_time, appointment_date')
        .gte('appointment_date', start)
        .lte('appointment_date', end);

      if (error) throw error;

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

      setAppointmentStats({
        total,
        completed,
        cancelled,
        noShow,
        completionRate: Math.round(completionRate * 10) / 10,
        averageDuration: Math.round(averageDuration)
      });
    } catch (error) {
      console.error('Error fetching appointment stats:', error);
    }
  };

  const fetchCustomerStats = async () => {
    try {
      const { start, end } = getDateRange();
      
      // Total de clientes
      const { data: allCustomers, error: customersError } = await supabase
        .from('customers')
        .select('id, created_at');

      if (customersError) throw customersError;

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
          appointment_services(
            services(price)
          )
        `)
        .gte('appointment_date', start)
        .lte('appointment_date', end)
        .eq('status', 'concluido');

      if (revenueError) throw revenueError;

      const customerSpending: { [key: string]: number } = {};
      
      revenueData?.forEach(appointment => {
        if (!customerSpending[appointment.customer_id]) {
          customerSpending[appointment.customer_id] = 0;
        }
        
        appointment.appointment_services?.forEach(appointmentService => {
          customerSpending[appointment.customer_id] += appointmentService.services?.price || 0;
        });
      });

      const totalSpending = Object.values(customerSpending).reduce((sum, spending) => sum + spending, 0);
      const activeCustomers = Object.keys(customerSpending).length;
      const averageSpend = activeCustomers > 0 ? totalSpending / activeCustomers : 0;

      setCustomerStats({
        total,
        new: newCustomers,
        returning,
        retention: Math.round(retention * 10) / 10,
        averageSpend: Math.round(averageSpend)
      });
    } catch (error) {
      console.error('Error fetching customer stats:', error);
    }
  };

  const fetchTopServices = async () => {
    try {
      const { start, end } = getDateRange();
      
      // Buscar dados do período atual
      const { data: currentData, error: currentError } = await supabase
        .from('appointments')
        .select(`
          appointment_services(
            services(name, price)
          )
        `)
        .gte('appointment_date', start)
        .lte('appointment_date', end)
        .eq('status', 'concluido');

      if (currentError) throw currentError;

      // Calcular período anterior (mesmo número de dias)
      const currentPeriodDays = Math.ceil((new Date(end).getTime() - new Date(start).getTime()) / (1000 * 60 * 60 * 24));
      const previousStart = new Date(new Date(start).getTime() - currentPeriodDays * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
      const previousEnd = new Date(new Date(start).getTime() - 24 * 60 * 60 * 1000).toISOString().split('T')[0];
      
      // Buscar dados do período anterior
      const { data: previousData, error: previousError } = await supabase
        .from('appointments')
        .select(`
          appointment_services(
            services(name, price)
          )
        `)
        .gte('appointment_date', previousStart)
        .lte('appointment_date', previousEnd)
        .eq('status', 'concluido');

      if (previousError) throw previousError;

      // Processar dados do período atual
      const currentServiceStats: { [key: string]: { revenue: number; appointments: number } } = {};
      currentData?.forEach(appointment => {
        appointment.appointment_services?.forEach(appointmentService => {
          const serviceName = appointmentService.services?.name || 'Serviço não especificado';
          const price = appointmentService.services?.price || 0;
          
          if (!currentServiceStats[serviceName]) {
            currentServiceStats[serviceName] = { revenue: 0, appointments: 0 };
          }
          
          currentServiceStats[serviceName].revenue += price;
          currentServiceStats[serviceName].appointments += 1;
        });
      });

      // Processar dados do período anterior
      const previousServiceStats: { [key: string]: { revenue: number; appointments: number } } = {};
      previousData?.forEach(appointment => {
        appointment.appointment_services?.forEach(appointmentService => {
          const serviceName = appointmentService.services?.name || 'Serviço não especificado';
          const price = appointmentService.services?.price || 0;
          
          if (!previousServiceStats[serviceName]) {
            previousServiceStats[serviceName] = { revenue: 0, appointments: 0 };
          }
          
          previousServiceStats[serviceName].revenue += price;
          previousServiceStats[serviceName].appointments += 1;
        });
      });

      // Calcular crescimento e criar array final
      const topServicesArray = Object.entries(currentServiceStats)
        .map(([name, currentStats]) => {
          const previousStats = previousServiceStats[name];
          let growth = 'Novo';
          
          if (previousStats) {
            const currentRevenue = currentStats.revenue;
            const previousRevenue = previousStats.revenue;
            
            if (previousRevenue === 0 && currentRevenue === 0) {
              growth = '0.0%';
            } else if (previousRevenue === 0 && currentRevenue > 0) {
              growth = '+100.0%';
            } else if (previousRevenue > 0) {
              const growthPercent = ((currentRevenue - previousRevenue) / previousRevenue) * 100;
              growth = `${growthPercent >= 0 ? '+' : ''}${growthPercent.toFixed(1)}%`;
            }
          }
          
          return {
            name,
            revenue: currentStats.revenue,
            appointments: currentStats.appointments,
            growth
          };
        })
        .sort((a, b) => b.revenue - a.revenue)
        .slice(0, 5);

      setTopServices(topServicesArray);
    } catch (error) {
      console.error('Error fetching top services:', error);
    }
  };

  // Função para calcular o nível baseado no número de agendamentos
  const calculateEmployeeLevel = (appointments: number): number => {
    if (appointments === 0) return 0;
    return Math.min(Math.ceil(appointments / 99), 100);
  };

  // Função para obter a cor do nível
  const getLevelColor = (level: number): string => {
    if (level === 0) return 'text-gray-500';
    if (level <= 10) return 'text-blue-600';
    if (level <= 25) return 'text-green-600';
    if (level <= 50) return 'text-yellow-600';
    if (level <= 75) return 'text-orange-600';
    return 'text-red-600';
  };

  const fetchTopEmployees = async () => {
    try {
      const { start, end } = getDateRange();
      
      const { data, error } = await supabase
        .from('appointments')
        .select(`
          employee_id,
          employees(name),
          appointment_services(
            services(price)
          )
        `)
        .gte('appointment_date', start)
        .lte('appointment_date', end)
        .eq('status', 'concluido');

      if (error) throw error;

      const employeeStats: { [key: string]: { name: string; revenue: number; appointments: number } } = {};
      
      data?.forEach(appointment => {
        const employeeName = appointment.employees?.name || 'Funcionário não especificado';
        const employeeId = appointment.employee_id;
        
        if (!employeeStats[employeeId]) {
          employeeStats[employeeId] = { name: employeeName, revenue: 0, appointments: 0 };
        }
        
        employeeStats[employeeId].appointments += 1;
        
        appointment.appointment_services?.forEach(appointmentService => {
          employeeStats[employeeId].revenue += appointmentService.services?.price || 0;
        });
      });

      const topEmployeesArray = Object.values(employeeStats)
        .map(stats => ({
          name: stats.name,
          revenue: stats.revenue,
          appointments: stats.appointments,
          level: calculateEmployeeLevel(stats.appointments)
        }))
        .sort((a, b) => b.revenue - a.revenue)
        .slice(0, 4);

      setTopEmployees(topEmployeesArray);
    } catch (error) {
      console.error('Error fetching top employees:', error);
    }
  };

  const handleExportReport = () => {
    // Criar conteúdo HTML para o PDF
    const reportContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <title>Relatório de Desempenho - ${new Date().toLocaleDateString('pt-BR')}</title>
        <style>
          body { font-family: Arial, sans-serif; margin: 20px; color: #333; }
          .header { text-align: center; margin-bottom: 30px; border-bottom: 2px solid #8B5CF6; padding-bottom: 20px; }
          .stats-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 20px; margin-bottom: 30px; }
          .stat-card { border: 1px solid #ddd; padding: 15px; border-radius: 8px; }
          .stat-title { font-size: 14px; color: #666; margin-bottom: 5px; }
          .stat-value { font-size: 24px; font-weight: bold; color: #8B5CF6; }
          .stat-desc { font-size: 12px; color: #888; margin-top: 5px; }
          .section { margin-bottom: 30px; }
          .section-title { font-size: 18px; font-weight: bold; margin-bottom: 15px; color: #8B5CF6; border-bottom: 1px solid #eee; padding-bottom: 5px; }
          .table { width: 100%; border-collapse: collapse; margin-bottom: 20px; }
          .table th, .table td { border: 1px solid #ddd; padding: 8px; text-align: left; }
          .table th { background-color: #f8f9fa; font-weight: bold; }
          .revenue-item { display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #eee; }
          @media print { body { margin: 0; } }
        </style>
      </head>
      <body>
        <div class="header">
          <h1>Relatório de Desempenho</h1>
          <p>Período: Últimos ${selectedPeriod} dias | Gerado em: ${new Date().toLocaleDateString('pt-BR')} às ${new Date().toLocaleTimeString('pt-BR')}</p>
        </div>
        
        <div class="stats-grid">
          <div class="stat-card">
            <div class="stat-title">Receita Total</div>
            <div class="stat-value">R$ ${totalRevenue.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</div>
            <div class="stat-desc">Últimos ${selectedPeriod} dias</div>
          </div>
          <div class="stat-card">
            <div class="stat-title">Agendamentos</div>
            <div class="stat-value">${appointmentStats.total}</div>
            <div class="stat-desc">${appointmentStats.completed} concluídos, ${appointmentStats.cancelled} cancelados</div>
          </div>
          <div class="stat-card">
            <div class="stat-title">Novos Clientes</div>
            <div class="stat-value">${customerStats.new}</div>
            <div class="stat-desc">${customerStats.returning} clientes recorrentes</div>
          </div>
          <div class="stat-card">
            <div class="stat-title">Taxa de Conclusão</div>
            <div class="stat-value">${appointmentStats.completionRate}%</div>
            <div class="stat-desc">Duração média: ${appointmentStats.averageDuration} min</div>
          </div>
        </div>
        
        <div class="section">
          <div class="section-title">Estatísticas de Agendamentos</div>
          <table class="table">
            <tr>
              <th>Métrica</th>
              <th>Valor</th>
            </tr>
            <tr>
              <td>Total de Agendamentos</td>
              <td>${appointmentStats.total}</td>
            </tr>
            <tr>
              <td>Agendamentos Concluídos</td>
              <td>${appointmentStats.completed}</td>
            </tr>
            <tr>
              <td>Agendamentos Cancelados</td>
              <td>${appointmentStats.cancelled}</td>
            </tr>
            <tr>
              <td>Não Compareceram</td>
              <td>${appointmentStats.noShow}</td>
            </tr>
            <tr>
              <td>Taxa de Conclusão</td>
              <td>${appointmentStats.completionRate}%</td>
            </tr>
            <tr>
              <td>Duração Média</td>
              <td>${appointmentStats.averageDuration} minutos</td>
            </tr>
          </table>
        </div>
        
        <div class="section">
          <div class="section-title">Estatísticas de Clientes</div>
          <table class="table">
            <tr>
              <th>Métrica</th>
              <th>Valor</th>
            </tr>
            <tr>
              <td>Total de Clientes</td>
              <td>${customerStats.total}</td>
            </tr>
            <tr>
              <td>Novos Clientes</td>
              <td>${customerStats.new}</td>
            </tr>
            <tr>
              <td>Clientes Recorrentes</td>
              <td>${customerStats.returning}</td>
            </tr>
            <tr>
              <td>Taxa de Retenção</td>
              <td>${customerStats.retention}%</td>
            </tr>
            <tr>
              <td>Gasto Médio por Cliente</td>
              <td>R$ ${customerStats.averageSpend.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</td>
            </tr>
          </table>
        </div>
        
        ${topServices.length > 0 ? `
        <div class="section">
          <div class="section-title">Serviços Mais Populares</div>
          <table class="table">
            <tr>
              <th>Serviço</th>
              <th>Receita</th>
              <th>Agendamentos</th>
            </tr>
            ${topServices.map(service => `
            <tr>
              <td>${service.name}</td>
              <td>R$ ${service.revenue.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</td>
              <td>${service.appointments}</td>
            </tr>
            `).join('')}
          </table>
        </div>
        ` : ''}
        
        ${topEmployees.length > 0 ? `
        <div class="section">
          <div class="section-title">Desempenho dos Funcionários</div>
          <table class="table">
            <tr>
              <th>Funcionário</th>
              <th>Receita</th>
              <th>Agendamentos</th>
            </tr>
            ${topEmployees.map(employee => `
            <tr>
              <td>${employee.name}</td>
              <td>R$ ${employee.revenue.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</td>
              <td>${employee.appointments}</td>
            </tr>
            `).join('')}
          </table>
        </div>
        ` : ''}
        
        ${revenueData.length > 0 ? `
        <div class="section">
          <div class="section-title">Receita por Período</div>
          ${revenueData.map(item => `
          <div class="revenue-item">
            <span>${item.period}</span>
            <span>R$ ${item.revenue.toLocaleString('pt-BR', { minimumFractionDigits: 2 })} (${item.appointments} agendamentos)</span>
          </div>
          `).join('')}
        </div>
        ` : ''}
      </body>
      </html>
    `;
    
    // Criar e baixar o arquivo
    const blob = new Blob([reportContent], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `relatorio-desempenho-${new Date().toISOString().split('T')[0]}.html`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    
    toast({
      title: "Relatório Exportado",
      description: "O relatório foi exportado com sucesso. Você pode imprimir como PDF usando Ctrl+P.",
    });
  };

  return (
    <DashboardLayout>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-8">
        <div className="mb-6 sm:mb-8">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-foreground flex items-center gap-2 sm:gap-3">
                <BarChart3 className="h-6 w-6 sm:h-8 sm:w-8 text-purple-600" />
                Relatórios
              </h1>
              <p className="text-sm sm:text-base text-muted-foreground mt-1 sm:mt-2">Análise detalhada do desempenho do seu salão</p>
            </div>
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 sm:gap-3">
              <Select value={selectedPeriod} onValueChange={setSelectedPeriod}>
                <SelectTrigger className="w-full sm:w-40">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="7">Últimos 7 dias</SelectItem>
                  <SelectItem value="30">Últimos 30 dias</SelectItem>
                  <SelectItem value="90">Últimos 3 meses</SelectItem>
                  <SelectItem value="365">Último ano</SelectItem>
                </SelectContent>
              </Select>
              <Button onClick={handleExportReport} variant="outline" className="flex items-center justify-center gap-2">
                <Download className="h-4 w-4" />
                <span className="sm:inline">Exportar</span>
              </Button>
            </div>
          </div>
        </div>

        <Tabs defaultValue="overview" className="space-y-4 sm:space-y-6">
          <TabsList className="grid w-full grid-cols-2 sm:grid-cols-4">
            <TabsTrigger value="overview" className="text-xs sm:text-sm">Visão Geral</TabsTrigger>
            <TabsTrigger value="revenue" className="text-xs sm:text-sm">Receita</TabsTrigger>
            <TabsTrigger value="services" className="text-xs sm:text-sm">Serviços</TabsTrigger>
            <TabsTrigger value="employees" className="text-xs sm:text-sm">Funcionários</TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-4 sm:space-y-6">
            {/* Cards de Estatísticas Principais */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-xs sm:text-sm font-medium">Receita Total</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-lg sm:text-2xl font-bold">
                    {loading ? 'Carregando...' : `R$ ${totalRevenue.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Últimos {selectedPeriod} dias
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-xs sm:text-sm font-medium">Agendamentos</CardTitle>
                  <Calendar className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-lg sm:text-2xl font-bold">
                    {loading ? 'Carregando...' : appointmentStats.total}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {appointmentStats.completed} concluídos, {appointmentStats.cancelled} cancelados
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-xs sm:text-sm font-medium">Novos Clientes</CardTitle>
                  <Users className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-lg sm:text-2xl font-bold">
                    {loading ? 'Carregando...' : customerStats.new}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {customerStats.returning} clientes recorrentes
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-xs sm:text-sm font-medium">Taxa de Conclusão</CardTitle>
                  <TrendingUp className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-lg sm:text-2xl font-bold">
                    {loading ? 'Carregando...' : `${appointmentStats.completionRate}%`}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Duração média: {appointmentStats.averageDuration} min
                  </p>
                </CardContent>
              </Card>
            </div>

            {/* Gráfico de Evolução Semanal */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base sm:text-lg">Evolução Semanal</CardTitle>
                <CardDescription className="text-sm">Receita das últimas 6 semanas</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="h-60 sm:h-80 flex items-end justify-between gap-2 sm:gap-4 p-2 sm:p-4">
                  {weeklyRevenueData.map((data, index) => {
                    const maxRevenue = Math.max(...weeklyRevenueData.map(d => d.revenue));
                    const height = maxRevenue > 0 ? (data.revenue / maxRevenue) * (window.innerWidth < 640 ? 120 : 200) : 0;
                    
                    return (
                      <div key={index} className="flex flex-col items-center gap-1 sm:gap-2 flex-1">
                        <div className="text-xs font-medium">
                          R$ {data.revenue >= 1000 ? `${(data.revenue / 1000).toFixed(1)}k` : data.revenue.toFixed(0)}
                        </div>
                        <div 
                          className="bg-gradient-to-t from-purple-600 to-purple-400 rounded-t-md w-full transition-all hover:from-purple-700 hover:to-purple-500 cursor-pointer"
                          style={{ height: `${Math.max(height, 4)}px` }}
                          title={`Semana ${data.period}: R$ ${data.revenue.toFixed(2)} - ${data.appointments} agendamentos`}
                        />
                        <div className="text-xs text-muted-foreground">{data.period}</div>
                      </div>
                    );
                  })}
                  {weeklyRevenueData.length === 0 && (
                    <div className="flex items-center justify-center w-full h-full text-gray-500">
                      <div className="text-center">
                        <Calendar className="w-8 h-8 mx-auto mb-2 opacity-50" />
                        <p className="text-sm">Nenhum dado disponível</p>
                      </div>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Estatísticas de Agendamentos e Clientes */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-sm sm:text-base">
                    <Calendar className="h-4 w-4 sm:h-5 sm:w-5" />
                    Estatísticas de Agendamentos
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3 sm:space-y-4">
                  <div className="flex justify-between items-center">
                    <span className="text-xs sm:text-sm">Total de Agendamentos</span>
                    <span className="font-semibold text-sm sm:text-base">{appointmentStats.total}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-xs sm:text-sm">Concluídos</span>
                    <span className="font-semibold text-green-600 text-sm sm:text-base">{appointmentStats.completed}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-xs sm:text-sm">Cancelados</span>
                    <span className="font-semibold text-red-600 text-sm sm:text-base">{appointmentStats.cancelled}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-xs sm:text-sm">Não Compareceram</span>
                    <span className="font-semibold text-orange-600 text-sm sm:text-base">{appointmentStats.noShow}</span>
                  </div>
                  <div className="flex justify-between items-center pt-2 border-t">
                    <span className="text-xs sm:text-sm">Duração Média</span>
                    <span className="font-semibold text-sm sm:text-base">{appointmentStats.averageDuration} min</span>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-sm sm:text-base">
                    <Users className="h-4 w-4 sm:h-5 sm:w-5" />
                    Estatísticas de Clientes
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3 sm:space-y-4">
                  <div className="flex justify-between items-center">
                    <span className="text-xs sm:text-sm">Total de Clientes</span>
                    <span className="font-semibold text-sm sm:text-base">{customerStats.total}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-xs sm:text-sm">Novos Clientes</span>
                    <span className="font-semibold text-blue-600 text-sm sm:text-base">{customerStats.new}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-xs sm:text-sm">Clientes Recorrentes</span>
                    <span className="font-semibold text-green-600 text-sm sm:text-base">{customerStats.returning}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-xs sm:text-sm">Taxa de Retenção</span>
                    <span className="font-semibold text-sm sm:text-base">{customerStats.retention}%</span>
                  </div>
                  <div className="flex justify-between items-center pt-2 border-t">
                    <span className="text-xs sm:text-sm">Gasto Médio</span>
                    <span className="font-semibold text-sm sm:text-base">R$ {customerStats.averageSpend}</span>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="revenue" className="space-y-4 sm:space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-base sm:text-lg">Análise de Receita Detalhada</CardTitle>
                <CardDescription className="text-sm">Receita por período e categoria</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="h-64 sm:h-96">
                  {weeklyRevenueData.length > 0 ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={weeklyRevenueData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                        <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
                        <XAxis 
                          dataKey="week" 
                          className="text-xs sm:text-sm"
                          tick={{ fontSize: 12 }}
                        />
                        <YAxis 
                          className="text-xs sm:text-sm"
                          tick={{ fontSize: 12 }}
                          tickFormatter={(value) => `R$ ${value.toLocaleString()}`}
                        />
                        <Tooltip 
                          formatter={(value: any, name: string) => [
                            `R$ ${value.toLocaleString()}`, 
                            name === 'revenue' ? 'Receita' : 'Agendamentos'
                          ]}
                          labelFormatter={(label) => `Semana: ${label}`}
                          contentStyle={{
                            backgroundColor: 'hsl(var(--background))',
                            border: '1px solid hsl(var(--border))',
                            borderRadius: '6px'
                          }}
                        />
                        <Bar 
                          dataKey="revenue" 
                          fill="url(#revenueGradient)" 
                          radius={[4, 4, 0, 0]}
                          name="revenue"
                        />
                        <defs>
                          <linearGradient id="revenueGradient" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#8b5cf6" stopOpacity={0.8} />
                            <stop offset="100%" stopColor="#8b5cf6" stopOpacity={0.3} />
                          </linearGradient>
                        </defs>
                      </BarChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="h-full flex items-center justify-center text-muted-foreground">
                      <div className="text-center">
                        <BarChart3 className="h-12 w-12 sm:h-16 sm:w-16 mx-auto mb-4 opacity-50" />
                        <p className="text-sm sm:text-base">Nenhum dado de receita disponível para o período selecionado</p>
                      </div>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
            
            {/* Card adicional com estatísticas de receita */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <Card>
                <CardContent className="p-4 sm:p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs sm:text-sm font-medium text-muted-foreground">Receita Total</p>
                      <p className="text-lg sm:text-2xl font-bold">R$ {totalRevenue.toLocaleString()}</p>
                    </div>

                  </div>
                </CardContent>
              </Card>
              
              <Card>
                <CardContent className="p-4 sm:p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs sm:text-sm font-medium text-muted-foreground">Receita Média/Semana</p>
                      <p className="text-lg sm:text-2xl font-bold">
                        R$ {weeklyRevenueData.length > 0 
                          ? Math.round(weeklyRevenueData.reduce((acc, week) => acc + week.revenue, 0) / weeklyRevenueData.length).toLocaleString()
                          : '0'
                        }
                      </p>
                    </div>
                    <TrendingUp className="h-4 w-4 sm:h-5 sm:w-5 text-blue-600" />
                  </div>
                </CardContent>
              </Card>
              
              <Card>
                <CardContent className="p-4 sm:p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs sm:text-sm font-medium text-muted-foreground">Melhor Semana</p>
                      <p className="text-lg sm:text-2xl font-bold">
                        R$ {weeklyRevenueData.length > 0 
                          ? Math.max(...weeklyRevenueData.map(w => w.revenue)).toLocaleString()
                          : '0'
                        }
                      </p>
                    </div>
                    <Calendar className="h-4 w-4 sm:h-5 sm:w-5 text-purple-600" />
                  </div>
                </CardContent>
              </Card>
              
              <Card>
                <CardContent className="p-4 sm:p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs sm:text-sm font-medium text-muted-foreground">Taxa de Crescimento</p>
                      <p className="text-lg sm:text-2xl font-bold">
                        {weeklyRevenueData.length >= 2 ? (
                          (() => {
                            const lastWeek = weeklyRevenueData[weeklyRevenueData.length - 1]?.revenue || 0;
                            const previousWeek = weeklyRevenueData[weeklyRevenueData.length - 2]?.revenue || 0;
                            
                            if (previousWeek === 0 && lastWeek === 0) {
                              return <span className="text-muted-foreground">0.0%</span>;
                            }
                            
                            if (previousWeek === 0 && lastWeek > 0) {
                              return <span className="text-green-600">+100.0%</span>;
                            }
                            
                            const growth = ((lastWeek - previousWeek) / previousWeek * 100);
                            return (
                              <span className={growth >= 0 ? 'text-green-600' : 'text-red-600'}>
                                {growth >= 0 ? '+' : ''}{growth.toFixed(1)}%
                              </span>
                            );
                          })()
                        ) : weeklyRevenueData.length === 1 ? (
                          <span className="text-blue-600">Primeira semana</span>
                        ) : (
                          <span className="text-muted-foreground">Sem dados</span>
                        )}
                      </p>
                    </div>
                    {weeklyRevenueData.length >= 2 ? (() => {
                      const lastWeek = weeklyRevenueData[weeklyRevenueData.length - 1]?.revenue || 0;
                      const previousWeek = weeklyRevenueData[weeklyRevenueData.length - 2]?.revenue || 0;
                      
                      if (previousWeek === 0 && lastWeek === 0) {
                        return <Calendar className="h-4 w-4 sm:h-5 sm:w-5 text-muted-foreground" />;
                      }
                      
                      if (previousWeek === 0 && lastWeek > 0) {
                        return <TrendingUp className="h-4 w-4 sm:h-5 sm:w-5 text-green-600" />;
                      }
                      
                      const growth = ((lastWeek - previousWeek) / previousWeek * 100);
                      return growth >= 0 ? 
                        <TrendingUp className="h-4 w-4 sm:h-5 sm:w-5 text-green-600" /> : 
                        <TrendingDown className="h-4 w-4 sm:h-5 sm:w-5 text-red-600" />;
                    })() : weeklyRevenueData.length === 1 ? (
                      <Calendar className="h-4 w-4 sm:h-5 sm:w-5 text-blue-600" />
                    ) : (
                      <BarChart3 className="h-4 w-4 sm:h-5 sm:w-5 text-muted-foreground" />
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="services" className="space-y-4 sm:space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-base sm:text-lg">Serviços Mais Populares</CardTitle>
                <CardDescription className="text-sm">Ranking dos serviços por receita e volume</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3 sm:space-y-4">
                  {topServices.map((service, index) => (
                    <div key={index} className="flex items-center justify-between p-3 sm:p-4 border rounded-lg">
                      <div className="flex items-center gap-3 sm:gap-4 flex-1 min-w-0">
                        <div className="w-6 h-6 sm:w-8 sm:h-8 bg-purple-100 text-purple-600 rounded-full flex items-center justify-center font-semibold text-xs sm:text-sm">
                          {index + 1}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="font-medium text-sm sm:text-base truncate">{service.name}</p>
                          <p className="text-xs sm:text-sm text-muted-foreground">{service.appointments} agendamentos</p>
                        </div>
                      </div>
                      <div className="text-right ml-2">
                        <p className="font-semibold text-sm sm:text-base">R$ {service.revenue.toLocaleString()}</p>
                        <Badge 
                          variant="secondary" 
                          className={`text-xs ${
                            service.growth === 'Novo' 
                              ? 'text-blue-600' 
                              : service.growth.startsWith('+') 
                                ? 'text-green-600' 
                                : service.growth.startsWith('-') 
                                  ? 'text-red-600' 
                                  : 'text-gray-600'
                          }`}
                        >
                          {service.growth}
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="employees" className="space-y-4 sm:space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-base sm:text-lg">Desempenho dos Funcionários</CardTitle>
                <CardDescription className="text-sm">Ranking por receita gerada e avaliações</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3 sm:space-y-4">
                  {topEmployees.map((employee, index) => (
                    <div key={index} className="flex items-center justify-between p-3 sm:p-4 border rounded-lg">
                      <div className="flex items-center gap-3 sm:gap-4 flex-1 min-w-0">
                        <div className="w-8 h-8 sm:w-10 sm:h-10 bg-gradient-to-br from-purple-500 to-pink-500 rounded-full flex items-center justify-center text-white font-semibold text-xs sm:text-sm">
                          {employee.name.split(' ').map(n => n[0]).join('')}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="font-medium text-sm sm:text-base truncate">{employee.name}</p>
                          <p className="text-xs sm:text-sm text-muted-foreground">{employee.appointments} agendamentos</p>
                        </div>
                      </div>
                      <div className="text-right ml-2">
                        <p className="font-semibold text-sm sm:text-base">R$ {employee.revenue.toLocaleString()}</p>
                        <div className="flex items-center gap-1">
                          <Award className={`w-3 h-3 sm:w-4 sm:h-4 ${getLevelColor(employee.level)}`} />
                          <span className={`text-xs sm:text-sm font-medium ${getLevelColor(employee.level)}`}>
                            {employee.level === 0 ? 'Novo' : `Nível ${employee.level}`}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
  );
};

export default ReportsPage;