import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

interface WeeklyData {
  period: string;
  revenue: number;
  appointments: number;
}

const TestWeeklyRevenue = () => {
  const [weeklyData, setWeeklyData] = useState<WeeklyData[]>([]);
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<any>({});

  const getDateRange = (days: number = 30) => {
    const end = new Date().toISOString().split('T')[0];
    const start = new Date();
    start.setDate(start.getDate() - days);
    return {
      start: start.toISOString().split('T')[0],
      end
    };
  };

  const testWeeklyRevenueData = async () => {
    setLoading(true);
    console.log('🔍 Testando dados de receita semanal...');
    
    try {
      const { start, end } = getDateRange(60); // 60 dias para ter mais semanas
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
        console.error('❌ Erro na query:', error);
        setResults({ error: error.message });
        return;
      }

      console.log('✅ Dados encontrados:', data?.length || 0, 'agendamentos');

      // Agrupar por semana
      const weeklyDataMap: { [key: string]: { revenue: number; appointments: number } } = {};
      let totalRevenue = 0;

      data?.forEach(appointment => {
        const date = new Date(appointment.appointment_date);
        const weekStart = new Date(date);
        weekStart.setDate(date.getDate() - date.getDay()); // Início da semana (domingo)
        const weekKey = weekStart.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
        
        if (!weeklyDataMap[weekKey]) {
          weeklyDataMap[weekKey] = { revenue: 0, appointments: 0 };
        }
        
        weeklyDataMap[weekKey].appointments += 1;
        
        // Usar total_price se disponível, senão somar preços dos serviços
        let appointmentRevenue = appointment.total_price || 0;
        
        if (!appointmentRevenue && appointment.appointment_services) {
          appointment.appointment_services.forEach((appointmentService: any) => {
            appointmentRevenue += appointmentService.services?.price || 0;
          });
        }
        
        weeklyDataMap[weekKey].revenue += appointmentRevenue;
        totalRevenue += appointmentRevenue;
      });

      const weeklyArray = Object.entries(weeklyDataMap)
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

      console.log('📊 Dados semanais processados:', weeklyArray);
      console.log('💰 Receita total:', totalRevenue);

      setWeeklyData(weeklyArray);
      setResults({
        totalRevenue,
        weeksCount: weeklyArray.length,
        totalAppointments: data?.length || 0,
        weeklyBreakdown: weeklyArray,
        dateRange: { start, end },
        rawData: data
      });
      
    } catch (error) {
      console.error('❌ Erro geral:', error);
      setResults({ error: error.toString() });
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(value);
  };

  return (
    <div className="space-y-6 p-6">
      <Card>
        <CardHeader>
          <CardTitle>Teste de Receita Semanal</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <Button onClick={testWeeklyRevenueData} disabled={loading}>
            {loading ? 'Carregando...' : 'Testar Dados Semanais'}
          </Button>
          
          {loading && (
            <div className="text-center py-4">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900 mx-auto"></div>
              <p className="mt-2">Processando dados...</p>
            </div>
          )}
          
          {results.error && (
            <div className="bg-red-50 p-4 rounded-lg">
              <h3 className="font-semibold text-red-800 mb-2">Erro:</h3>
              <p className="text-red-700">{results.error}</p>
            </div>
          )}
          
          {results.totalRevenue !== undefined && (
            <div className="bg-green-50 p-4 rounded-lg">
              <h3 className="font-semibold text-green-800 mb-2">Resumo dos Dados:</h3>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p><strong>Receita Total:</strong> {formatCurrency(results.totalRevenue)}</p>
                  <p><strong>Total de Agendamentos:</strong> {results.totalAppointments}</p>
                </div>
                <div>
                  <p><strong>Número de Semanas:</strong> {results.weeksCount}</p>
                  <p><strong>Média por Semana:</strong> {formatCurrency(results.weeksCount > 0 ? results.totalRevenue / results.weeksCount : 0)}</p>
                </div>
              </div>
              <div className="mt-2">
                <p className="text-sm text-gray-600">Período: {results.dateRange?.start} até {results.dateRange?.end}</p>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {weeklyData.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Gráfico de Evolução Semanal</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={weeklyData}>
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
      )}

      {results.weeklyBreakdown && (
        <Card>
          <CardHeader>
            <CardTitle>Detalhamento Semanal</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="max-h-64 overflow-y-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b">
                    <th className="text-left p-2">Semana</th>
                    <th className="text-right p-2">Receita</th>
                    <th className="text-right p-2">Agendamentos</th>
                    <th className="text-right p-2">Média</th>
                  </tr>
                </thead>
                <tbody>
                  {results.weeklyBreakdown.map((week: WeeklyData, index: number) => (
                    <tr key={index} className="border-b">
                      <td className="p-2">{week.period}</td>
                      <td className="text-right p-2">{formatCurrency(week.revenue)}</td>
                      <td className="text-right p-2">{week.appointments}</td>
                      <td className="text-right p-2">
                        {week.appointments > 0 ? formatCurrency(week.revenue / week.appointments) : 'R$ 0,00'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default TestWeeklyRevenue;