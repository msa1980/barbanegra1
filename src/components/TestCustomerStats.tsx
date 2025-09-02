import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

interface CustomerStats {
  total: number;
  new: number;
  returning: number;
  retention: number;
  averageSpend: number;
}

const TestCustomerStats = () => {
  const [customerStats, setCustomerStats] = useState<CustomerStats | null>(null);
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

  const testCustomerStats = async () => {
    setLoading(true);
    console.log('🔍 Testando estatísticas de clientes...');
    
    try {
      const { start, end } = getDateRange();
      console.log('📅 Período:', start, 'até', end);
      
      // 1. Buscar todos os clientes
      console.log('👥 Buscando todos os clientes...');
      const { data: allCustomers, error: customersError } = await supabase
        .from('customers')
        .select('id, created_at, name');

      if (customersError) {
        console.error('❌ Erro na query de clientes:', customersError);
        setResults({ error: customersError.message });
        return;
      }

      console.log('✅ Total de clientes encontrados:', allCustomers?.length || 0);
      console.log('📋 Primeiros 5 clientes:', allCustomers?.slice(0, 5));

      const total = allCustomers?.length || 0;
      
      // 2. Filtrar novos clientes no período
      const newCustomers = allCustomers?.filter(customer => {
        const createdDate = new Date(customer.created_at).toISOString().split('T')[0];
        const isInPeriod = createdDate >= start && createdDate <= end;
        if (isInPeriod) {
          console.log('🆕 Novo cliente no período:', customer.name, 'criado em:', createdDate);
        }
        return isInPeriod;
      }) || [];
      
      console.log('🆕 Novos clientes no período:', newCustomers.length);
      
      const returning = total - newCustomers.length;
      const retention = total > 0 ? (returning / total) * 100 : 0;
      
      console.log('🔄 Clientes recorrentes:', returning);
      console.log('📊 Taxa de retenção:', retention.toFixed(1) + '%');

      // 3. Buscar receita por cliente
      console.log('💰 Buscando receita por cliente...');
      const { data: revenueData, error: revenueError } = await supabase
        .from('appointments')
        .select(`
          customer_id,
          total_price,
          customers(name),
          appointment_services(
            services(price, name)
          )
        `)
        .gte('appointment_date', start)
        .lte('appointment_date', end)
        .eq('status', 'concluido');

      if (revenueError) {
        console.error('❌ Erro na query de receita por cliente:', revenueError);
        setResults({ error: revenueError.message });
        return;
      }

      console.log('✅ Agendamentos concluídos encontrados:', revenueData?.length || 0);
      console.log('📋 Primeiros 3 agendamentos:', revenueData?.slice(0, 3));

      // 4. Calcular gasto por cliente
      const customerSpending: { [key: string]: { total: number; name: string; appointments: number } } = {};
      
      revenueData?.forEach(appointment => {
        const customerId = appointment.customer_id;
        const customerName = (appointment.customers as any)?.name || 'Cliente desconhecido';
        
        if (!customerSpending[customerId]) {
          customerSpending[customerId] = { total: 0, name: customerName, appointments: 0 };
        }
        
        customerSpending[customerId].appointments += 1;
        
        let appointmentRevenue = appointment.total_price || 0;
        
        if (!appointmentRevenue && appointment.appointment_services) {
          appointment.appointment_services.forEach((appointmentService: any) => {
            const servicePrice = appointmentService.services?.price || 0;
            appointmentRevenue += servicePrice;
            console.log('💵 Serviço:', appointmentService.services?.name, 'Preço:', servicePrice);
          });
        }
        
        customerSpending[customerId].total += appointmentRevenue;
        console.log('💰 Cliente:', customerName, 'Receita do agendamento:', appointmentRevenue);
      });

      console.log('📊 Resumo de gastos por cliente:');
      Object.entries(customerSpending).forEach(([id, data]) => {
        console.log(`👤 ${data.name}: ${data.appointments} agendamentos, R$ ${data.total.toFixed(2)}`);
      });

      const totalSpending = Object.values(customerSpending).reduce((sum, customer) => sum + customer.total, 0);
      const activeCustomers = Object.keys(customerSpending).length;
      const averageSpend = activeCustomers > 0 ? totalSpending / activeCustomers : 0;

      console.log('💰 Receita total:', totalSpending);
      console.log('👥 Clientes ativos:', activeCustomers);
      console.log('💵 Gasto médio por cliente:', averageSpend.toFixed(2));

      const stats: CustomerStats = {
        total,
        new: newCustomers.length,
        returning,
        retention: Math.round(retention * 10) / 10,
        averageSpend: Math.round(averageSpend * 100) / 100
      };

      console.log('📈 Estatísticas finais:', stats);
      setCustomerStats(stats);
      setResults({
        stats,
        totalCustomers: total,
        newCustomersInPeriod: newCustomers.length,
        returningCustomers: returning,
        retentionRate: retention,
        totalRevenue: totalSpending,
        activeCustomers,
        averageSpendPerCustomer: averageSpend,
        customerBreakdown: Object.entries(customerSpending).map(([id, data]) => ({
          id,
          name: data.name,
          appointments: data.appointments,
          total: data.total
        })),
        dateRange: { start, end },
        rawCustomers: allCustomers,
        rawAppointments: revenueData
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
          <CardTitle>Teste de Estatísticas de Clientes</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <Button onClick={testCustomerStats} disabled={loading}>
            {loading ? 'Carregando...' : 'Testar Estatísticas de Clientes'}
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
          
          {results.stats && (
            <div className="bg-green-50 p-4 rounded-lg">
              <h3 className="font-semibold text-green-800 mb-2">Estatísticas de Clientes:</h3>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p><strong>Total de Clientes:</strong> {results.totalCustomers}</p>
                  <p><strong>Novos Clientes:</strong> {results.newCustomersInPeriod}</p>
                  <p><strong>Clientes Recorrentes:</strong> {results.returningCustomers}</p>
                </div>
                <div>
                  <p><strong>Taxa de Retenção:</strong> {results.retentionRate.toFixed(1)}%</p>
                  <p><strong>Clientes Ativos:</strong> {results.activeCustomers}</p>
                  <p><strong>Gasto Médio:</strong> {formatCurrency(results.averageSpendPerCustomer)}</p>
                </div>
              </div>
              <div className="mt-2">
                <p className="text-sm text-gray-600">Período: {results.dateRange?.start} até {results.dateRange?.end}</p>
                <p className="text-sm text-gray-600">Receita Total: {formatCurrency(results.totalRevenue)}</p>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {customerStats && (
        <Card>
          <CardHeader>
            <CardTitle>Resumo das Estatísticas</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
              <div className="text-center">
                <div className="text-2xl font-bold text-blue-600">{customerStats.total}</div>
                <div className="text-sm text-gray-600">Total</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-green-600">{customerStats.new}</div>
                <div className="text-sm text-gray-600">Novos</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-orange-600">{customerStats.returning}</div>
                <div className="text-sm text-gray-600">Recorrentes</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-purple-600">{customerStats.retention}%</div>
                <div className="text-sm text-gray-600">Retenção</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-indigo-600">{formatCurrency(customerStats.averageSpend)}</div>
                <div className="text-sm text-gray-600">Gasto Médio</div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {results.customerBreakdown && (
        <Card>
          <CardHeader>
            <CardTitle>Detalhamento por Cliente</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="max-h-64 overflow-y-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b">
                    <th className="text-left p-2">Cliente</th>
                    <th className="text-right p-2">Agendamentos</th>
                    <th className="text-right p-2">Total Gasto</th>
                    <th className="text-right p-2">Média por Agendamento</th>
                  </tr>
                </thead>
                <tbody>
                  {results.customerBreakdown
                    .sort((a: any, b: any) => b.total - a.total)
                    .map((customer: any, index: number) => (
                    <tr key={index} className="border-b">
                      <td className="p-2">{customer.name}</td>
                      <td className="text-right p-2">{customer.appointments}</td>
                      <td className="text-right p-2">{formatCurrency(customer.total)}</td>
                      <td className="text-right p-2">
                        {customer.appointments > 0 ? formatCurrency(customer.total / customer.appointments) : 'R$ 0,00'}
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

export default TestCustomerStats;