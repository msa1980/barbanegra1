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
import { TrendingUp, TrendingDown, DollarSign, Users, Calendar, Download, FileText, BarChart3 } from 'lucide-react';
import DashboardLayout from '@/components/DashboardLayout';
import { useToast } from '@/hooks/use-toast';
import { formatDateOnlyBR, formatDateBR } from '@/lib/dateUtils';

const ReportsPage = () => {
  const [selectedPeriod, setSelectedPeriod] = useState('30');
  const [selectedService, setSelectedService] = useState('all');

  // Dados mockados para demonstração
  const revenueData = [
    { period: 'Jan', revenue: 15000, appointments: 120 },
    { period: 'Fev', revenue: 18000, appointments: 145 },
    { period: 'Mar', revenue: 22000, appointments: 180 },
    { period: 'Abr', revenue: 19000, appointments: 155 },
    { period: 'Mai', revenue: 25000, appointments: 200 },
    { period: 'Jun', revenue: 28000, appointments: 220 }
  ];

  const topServices = [
    { name: 'Corte Feminino', revenue: 8500, appointments: 85, growth: '+12%' },
    { name: 'Coloração', revenue: 6200, appointments: 31, growth: '+8%' },
    { name: 'Escova', revenue: 4800, appointments: 96, growth: '+15%' },
    { name: 'Manicure', revenue: 3200, appointments: 64, growth: '+5%' },
    { name: 'Pedicure', revenue: 2800, appointments: 56, growth: '+3%' }
  ];

  const topEmployees = [
    { name: 'Maria Silva', revenue: 12000, appointments: 95, rating: 4.9 },
    { name: 'Ana Costa', revenue: 10500, appointments: 88, rating: 4.8 },
    { name: 'Carla Santos', revenue: 9800, appointments: 82, rating: 4.7 },
    { name: 'Julia Oliveira', revenue: 8900, appointments: 75, rating: 4.6 }
  ];

  const appointmentStats = {
    total: 1247,
    completed: 1180,
    cancelled: 45,
    noShow: 22,
    completionRate: 94.6,
    averageDuration: 65
  };

  const customerStats = {
    total: 856,
    new: 124,
    returning: 732,
    retention: 85.5,
    averageSpend: 125
  };

  const handleExportReport = () => {
    // Implementar exportação de relatório
    console.log('Exportando relatório...');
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
                  <DollarSign className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-lg sm:text-2xl font-bold">R$ 28.450</div>
                  <p className="text-xs text-muted-foreground">
                    <span className="text-green-600">+12.5%</span> em relação ao mês anterior
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-xs sm:text-sm font-medium">Agendamentos</CardTitle>
                  <Calendar className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-lg sm:text-2xl font-bold">{appointmentStats.total}</div>
                  <p className="text-xs text-muted-foreground">
                    <span className="text-green-600">+8.2%</span> em relação ao mês anterior
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-xs sm:text-sm font-medium">Novos Clientes</CardTitle>
                  <Users className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-lg sm:text-2xl font-bold">{customerStats.new}</div>
                  <p className="text-xs text-muted-foreground">
                    <span className="text-green-600">+15.3%</span> em relação ao mês anterior
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-xs sm:text-sm font-medium">Taxa de Conclusão</CardTitle>
                  <TrendingUp className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-lg sm:text-2xl font-bold">{appointmentStats.completionRate}%</div>
                  <p className="text-xs text-muted-foreground">
                    <span className="text-green-600">+2.1%</span> em relação ao mês anterior
                  </p>
                </CardContent>
              </Card>
            </div>

            {/* Gráfico de Receita Mensal */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base sm:text-lg">Receita Mensal</CardTitle>
                <CardDescription className="text-sm">Evolução da receita nos últimos 6 meses</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="h-60 sm:h-80 flex items-end justify-between gap-2 sm:gap-4 p-2 sm:p-4">
                  {revenueData.map((data, index) => (
                    <div key={index} className="flex flex-col items-center gap-1 sm:gap-2 flex-1">
                      <div className="text-xs font-medium">R$ {(data.revenue / 1000).toFixed(0)}k</div>
                      <div 
                        className="bg-purple-600 rounded-t-md w-full transition-all hover:bg-purple-700"
                        style={{ height: `${(data.revenue / 30000) * (window.innerWidth < 640 ? 120 : 200)}px` }}
                      />
                      <div className="text-xs text-muted-foreground">{data.period}</div>
                    </div>
                  ))}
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
                <div className="h-64 sm:h-96 flex items-center justify-center text-muted-foreground">
                  <div className="text-center">
                    <BarChart3 className="h-12 w-12 sm:h-16 sm:w-16 mx-auto mb-4 opacity-50" />
                    <p className="text-sm sm:text-base">Gráfico de receita detalhado será implementado aqui</p>
                  </div>
                </div>
              </CardContent>
            </Card>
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
                        <Badge variant="secondary" className="text-green-600 text-xs">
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
                          <span className="text-xs sm:text-sm text-muted-foreground">★</span>
                          <span className="text-xs sm:text-sm font-medium">{employee.rating}</span>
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