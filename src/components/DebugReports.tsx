import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { RefreshCw } from 'lucide-react';

interface DebugInfo {
  totalAppointments?: number;
  completedAppointments?: number;
  recentAppointments?: number;
  totalRevenue?: number;
  weeklyRevenue?: any[];
  appointmentServices?: number;
  customers?: number;
  services?: number;
  employees?: number;
  sampleAppointments?: any[];
  error?: any;
}

const DebugReports = () => {
  const [debugInfo, setDebugInfo] = useState<DebugInfo>({});
  const [loading, setLoading] = useState(false);

  const runDebug = async () => {
    setLoading(true);
    const results: DebugInfo = {};

    try {
      console.log('🔍 Iniciando debug dos relatórios...');

      // 1. Verificar total de agendamentos
      const { count: totalAppointments } = await supabase
        .from('appointments')
        .select('*', { count: 'exact', head: true });
      
      results.totalAppointments = totalAppointments;
      console.log('📊 Total de agendamentos:', totalAppointments);

      // 2. Verificar agendamentos concluídos
      const { count: completedAppointments } = await supabase
        .from('appointments')
        .select('*', { count: 'exact', head: true })
        .eq('status', 'concluido');
      
      results.completedAppointments = completedAppointments;
      console.log('✅ Agendamentos concluídos:', completedAppointments);

      // 3. Verificar agendamentos recentes (últimos 30 dias)
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
      const startDate = thirtyDaysAgo.toISOString().split('T')[0];
      const endDate = new Date().toISOString().split('T')[0];

      const { count: recentAppointments } = await supabase
        .from('appointments')
        .select('*', { count: 'exact', head: true })
        .gte('appointment_date', startDate)
        .lte('appointment_date', endDate);
      
      results.recentAppointments = recentAppointments;
      console.log('📅 Agendamentos recentes (30 dias):', recentAppointments);

      // 4. Verificar receita total (agendamentos concluídos com serviços)
      const { data: revenueData, error: revenueError } = await supabase
        .from('appointments')
        .select(`
          appointment_services(
            services(price)
          )
        `)
        .gte('appointment_date', startDate)
        .lte('appointment_date', endDate)
        .eq('status', 'concluido');

      if (revenueError) {
        console.error('❌ Erro ao buscar receita:', revenueError);
        results.error = revenueError;
      } else {
        let totalRevenue = 0;
        revenueData?.forEach(appointment => {
          appointment.appointment_services?.forEach((appointmentService: any) => {
            totalRevenue += appointmentService.services?.price || 0;
          });
        });
        results.totalRevenue = totalRevenue;
        console.log('💰 Receita total (30 dias):', totalRevenue);
      }

      // 5. Verificar dados semanais
      const weeklyData = [];
      for (let i = 0; i < 6; i++) {
        const weekStart = new Date();
        weekStart.setDate(weekStart.getDate() - (i + 1) * 7);
        const weekEnd = new Date();
        weekEnd.setDate(weekEnd.getDate() - i * 7);

        const { data: weekAppointments } = await supabase
          .from('appointments')
          .select(`
            appointment_services(
              services(price)
            )
          `)
          .gte('appointment_date', weekStart.toISOString().split('T')[0])
          .lte('appointment_date', weekEnd.toISOString().split('T')[0])
          .eq('status', 'concluido');

        let weekRevenue = 0;
        weekAppointments?.forEach(appointment => {
          appointment.appointment_services?.forEach((appointmentService: any) => {
            weekRevenue += appointmentService.services?.price || 0;
          });
        });

        weeklyData.push({
          week: `Sem ${i + 1}`,
          revenue: weekRevenue,
          appointments: weekAppointments?.length || 0
        });
      }
      results.weeklyRevenue = weeklyData.reverse();
      console.log('📈 Dados semanais:', weeklyData);

      // 6. Verificar tabelas relacionadas
      const { count: appointmentServices } = await supabase
        .from('appointment_services')
        .select('*', { count: 'exact', head: true });
      results.appointmentServices = appointmentServices;

      const { count: customers } = await supabase
        .from('customers')
        .select('*', { count: 'exact', head: true });
      results.customers = customers;

      const { count: services } = await supabase
        .from('services')
        .select('*', { count: 'exact', head: true });
      results.services = services;

      const { count: employees } = await supabase
        .from('employees')
        .select('*', { count: 'exact', head: true });
      results.employees = employees;

      // 7. Buscar alguns agendamentos de exemplo
      const { data: sampleAppointments } = await supabase
        .from('appointments')
        .select(`
          id, appointment_date, start_time, status, total_price,
          customers(name, email),
          employees(name),
          appointment_services(
            services(name, price)
          )
        `)
        .order('created_at', { ascending: false })
        .limit(5);
      
      results.sampleAppointments = sampleAppointments;
      console.log('📋 Agendamentos de exemplo:', sampleAppointments);

    } catch (error) {
      console.error('❌ Erro no debug:', error);
      results.error = error;
    }

    setDebugInfo(results);
    setLoading(false);
    console.log('🏁 Debug concluído:', results);
  };

  useEffect(() => {
    runDebug();
  }, []);

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            Debug dos Relatórios
            <Button onClick={runDebug} disabled={loading} size="sm">
              <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
              Atualizar
            </Button>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="p-3 border rounded">
              <div className="text-sm font-medium">Total de Agendamentos</div>
              <div className="text-2xl font-bold">{debugInfo.totalAppointments || 0}</div>
            </div>
            
            <div className="p-3 border rounded">
              <div className="text-sm font-medium">Agendamentos Concluídos</div>
              <div className="text-2xl font-bold text-green-600">{debugInfo.completedAppointments || 0}</div>
            </div>
            
            <div className="p-3 border rounded">
              <div className="text-sm font-medium">Recentes (30 dias)</div>
              <div className="text-2xl font-bold text-blue-600">{debugInfo.recentAppointments || 0}</div>
            </div>
            
            <div className="p-3 border rounded">
              <div className="text-sm font-medium">Receita Total (30 dias)</div>
              <div className="text-2xl font-bold text-purple-600">
                R$ {(debugInfo.totalRevenue || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
              </div>
            </div>
            
            <div className="p-3 border rounded">
              <div className="text-sm font-medium">Clientes</div>
              <div className="text-2xl font-bold">{debugInfo.customers || 0}</div>
            </div>
            
            <div className="p-3 border rounded">
              <div className="text-sm font-medium">Serviços de Agendamento</div>
              <div className="text-2xl font-bold">{debugInfo.appointmentServices || 0}</div>
            </div>
          </div>

          {debugInfo.weeklyRevenue && (
            <div className="mt-6">
              <h3 className="text-lg font-semibold mb-3">Receita Semanal</h3>
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-2">
                {debugInfo.weeklyRevenue.map((week, index) => (
                  <div key={index} className="p-2 border rounded text-center">
                    <div className="text-xs font-medium">{week.week}</div>
                    <div className="text-sm font-bold">R$ {week.revenue.toFixed(2)}</div>
                    <div className="text-xs text-gray-500">{week.appointments} agend.</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {debugInfo.sampleAppointments && debugInfo.sampleAppointments.length > 0 && (
            <div className="mt-6">
              <h3 className="text-lg font-semibold mb-3">Agendamentos de Exemplo</h3>
              <div className="space-y-2">
                {debugInfo.sampleAppointments.map((appointment, index) => (
                  <div key={index} className="p-3 border rounded">
                    <div className="flex justify-between items-start">
                      <div>
                        <div className="font-medium">{appointment.customers?.name || 'Cliente não encontrado'}</div>
                        <div className="text-sm text-gray-600">
                          {appointment.appointment_date} às {appointment.start_time}
                        </div>
                        <div className="text-sm">
                          Status: <span className={`font-medium ${
                            appointment.status === 'concluido' ? 'text-green-600' :
                            appointment.status === 'cancelado' ? 'text-red-600' :
                            'text-blue-600'
                          }`}>{appointment.status}</span>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="font-bold">R$ {(appointment.total_price || 0).toFixed(2)}</div>
                        <div className="text-sm text-gray-600">
                          {appointment.appointment_services?.length || 0} serviços
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {debugInfo.error && (
            <div className="mt-6 p-4 bg-red-50 border border-red-200 rounded">
              <h3 className="text-lg font-semibold text-red-800 mb-2">Erro Encontrado</h3>
              <pre className="text-sm text-red-700 overflow-auto">
                {JSON.stringify(debugInfo.error, null, 2)}
              </pre>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default DebugReports;