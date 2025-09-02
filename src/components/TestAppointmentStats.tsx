import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

const TestAppointmentStats = () => {
  const [results, setResults] = useState<any>({});
  const [loading, setLoading] = useState(false);

  const getDateRange = () => {
    const end = new Date().toISOString().split('T')[0];
    const start = new Date();
    start.setDate(start.getDate() - 30);
    return {
      start: start.toISOString().split('T')[0],
      end
    };
  };

  const testAppointmentStats = async () => {
    setLoading(true);
    console.log('🔍 Testando estatísticas de agendamentos...');
    
    try {
      const { start, end } = getDateRange();
      console.log('📅 Período:', start, 'até', end);
      
      const { data, error } = await supabase
        .from('appointments')
        .select('status, start_time, end_time, appointment_date')
        .gte('appointment_date', start)
        .lte('appointment_date', end);

      if (error) {
        console.error('❌ Erro na query:', error);
        setResults({ error: error.message });
        return;
      }

      console.log('✅ Dados encontrados:', data);

      const total = data?.length || 0;
      const completed = data?.filter(a => a.status === 'concluido').length || 0;
      const cancelled = data?.filter(a => a.status === 'cancelado').length || 0;
      const noShow = data?.filter(a => a.status === 'nao_compareceu').length || 0;
      const scheduled = data?.filter(a => a.status === 'agendado').length || 0;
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
        scheduled,
        completionRate: Math.round(completionRate * 10) / 10,
        averageDuration: Math.round(averageDuration),
        rawData: data,
        dateRange: { start, end }
      };

      console.log('📊 Estatísticas calculadas:', stats);
      setResults(stats);
      
    } catch (error) {
      console.error('❌ Erro geral:', error);
      setResults({ error: error.toString() });
    } finally {
      setLoading(false);
    }
  };

  const testRevenueQuery = async () => {
    setLoading(true);
    console.log('🔍 Testando query de receita...');
    
    try {
      const { start, end } = getDateRange();
      
      const { data, error } = await supabase
        .from('appointments')
        .select(`
          appointment_date,
          total_price,
          status,
          appointment_services(
            services(price)
          )
        `)
        .gte('appointment_date', start)
        .lte('appointment_date', end)
        .eq('status', 'concluido');

      if (error) {
        console.error('❌ Erro na query de receita:', error);
        setResults({ revenueError: error.message });
        return;
      }

      console.log('✅ Dados de receita:', data);

      let totalRevenue = 0;
      const revenueDetails = [];

      data?.forEach(appointment => {
        let appointmentRevenue = appointment.total_price || 0;
        
        if (!appointmentRevenue && appointment.appointment_services) {
          appointment.appointment_services.forEach((appointmentService: any) => {
            appointmentRevenue += appointmentService.services?.price || 0;
          });
        }
        
        totalRevenue += appointmentRevenue;
        revenueDetails.push({
          date: appointment.appointment_date,
          totalPrice: appointment.total_price,
          calculatedRevenue: appointmentRevenue,
          services: appointment.appointment_services
        });
      });

      const revenueStats = {
        totalRevenue,
        appointmentsCount: data?.length || 0,
        revenueDetails,
        dateRange: { start, end }
      };

      console.log('💰 Estatísticas de receita:', revenueStats);
      setResults(prev => ({ ...prev, revenue: revenueStats }));
      
    } catch (error) {
      console.error('❌ Erro geral na receita:', error);
      setResults(prev => ({ ...prev, revenueError: error.toString() }));
    } finally {
      setLoading(false);
    }
  };

  const testCustomerStats = async () => {
    setLoading(true);
    console.log('🔍 Testando estatísticas de clientes...');
    
    try {
      const { start, end } = getDateRange();
      
      // Total de clientes
      const { data: allCustomers, error: customersError } = await supabase
        .from('customers')
        .select('id, created_at, name, email');

      if (customersError) {
        console.error('❌ Erro na query de clientes:', customersError);
        setResults(prev => ({ ...prev, customerError: customersError.message }));
        return;
      }

      const total = allCustomers?.length || 0;
      const newCustomers = allCustomers?.filter(customer => {
        const createdDate = new Date(customer.created_at).toISOString().split('T')[0];
        return createdDate >= start && createdDate <= end;
      }).length || 0;
      
      const returning = total - newCustomers;
      const retention = total > 0 ? (returning / total) * 100 : 0;

      const customerStats = {
        total,
        new: newCustomers,
        returning,
        retention: Math.round(retention * 10) / 10,
        allCustomers,
        dateRange: { start, end }
      };

      console.log('👥 Estatísticas de clientes:', customerStats);
      setResults(prev => ({ ...prev, customers: customerStats }));
      
    } catch (error) {
      console.error('❌ Erro geral nos clientes:', error);
      setResults(prev => ({ ...prev, customerError: error.toString() }));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6 p-6">
      <Card>
        <CardHeader>
          <CardTitle>Teste de Estatísticas de Agendamentos</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex gap-2">
            <Button onClick={testAppointmentStats} disabled={loading}>
              Testar Agendamentos
            </Button>
            <Button onClick={testRevenueQuery} disabled={loading}>
              Testar Receita
            </Button>
            <Button onClick={testCustomerStats} disabled={loading}>
              Testar Clientes
            </Button>
          </div>
          
          {loading && (
            <div className="text-center py-4">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900 mx-auto"></div>
              <p className="mt-2">Carregando...</p>
            </div>
          )}
          
          {results.error && (
            <div className="bg-red-50 p-4 rounded-lg">
              <h3 className="font-semibold text-red-800 mb-2">Erro:</h3>
              <p className="text-red-700">{results.error}</p>
            </div>
          )}
          
          {results.total !== undefined && (
            <div className="bg-blue-50 p-4 rounded-lg">
              <h3 className="font-semibold text-blue-800 mb-2">Estatísticas de Agendamentos:</h3>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Badge variant="outline">Total: {results.total}</Badge>
                </div>
                <div>
                  <Badge variant="outline" className="bg-green-100">Concluídos: {results.completed}</Badge>
                </div>
                <div>
                  <Badge variant="outline" className="bg-red-100">Cancelados: {results.cancelled}</Badge>
                </div>
                <div>
                  <Badge variant="outline" className="bg-yellow-100">Agendados: {results.scheduled}</Badge>
                </div>
                <div>
                  <Badge variant="outline">Taxa: {results.completionRate}%</Badge>
                </div>
                <div>
                  <Badge variant="outline">Duração: {results.averageDuration}min</Badge>
                </div>
              </div>
              <div className="mt-4">
                <p className="text-sm text-gray-600">Período: {results.dateRange?.start} até {results.dateRange?.end}</p>
              </div>
            </div>
          )}
          
          {results.revenue && (
            <div className="bg-green-50 p-4 rounded-lg">
              <h3 className="font-semibold text-green-800 mb-2">Estatísticas de Receita:</h3>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Badge variant="outline" className="bg-green-100">Receita Total: R$ {results.revenue.totalRevenue.toFixed(2)}</Badge>
                </div>
                <div>
                  <Badge variant="outline">Agendamentos: {results.revenue.appointmentsCount}</Badge>
                </div>
              </div>
              <div className="mt-2">
                <p className="text-sm text-gray-600">Média por agendamento: R$ {results.revenue.appointmentsCount > 0 ? (results.revenue.totalRevenue / results.revenue.appointmentsCount).toFixed(2) : '0.00'}</p>
              </div>
            </div>
          )}
          
          {results.customers && (
            <div className="bg-purple-50 p-4 rounded-lg">
              <h3 className="font-semibold text-purple-800 mb-2">Estatísticas de Clientes:</h3>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Badge variant="outline" className="bg-purple-100">Total: {results.customers.total}</Badge>
                </div>
                <div>
                  <Badge variant="outline" className="bg-blue-100">Novos: {results.customers.new}</Badge>
                </div>
                <div>
                  <Badge variant="outline">Recorrentes: {results.customers.returning}</Badge>
                </div>
                <div>
                  <Badge variant="outline">Retenção: {results.customers.retention}%</Badge>
                </div>
              </div>
            </div>
          )}
          
          {results.rawData && (
            <div className="bg-gray-50 p-4 rounded-lg max-h-64 overflow-y-auto">
              <h3 className="font-semibold mb-2">Dados Brutos (Primeiros 5):</h3>
              <pre className="text-xs">
                {JSON.stringify(results.rawData.slice(0, 5), null, 2)}
              </pre>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default TestAppointmentStats;