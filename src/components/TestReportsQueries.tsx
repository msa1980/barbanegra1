import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

const TestReportsQueries = () => {
  const [results, setResults] = useState<any>({});
  const [loading, setLoading] = useState(false);

  const testQuery1 = async () => {
    console.log('🔍 Testando Query 1: Total de agendamentos');
    try {
      const { data, error, count } = await supabase
        .from('appointments')
        .select('*', { count: 'exact' })
        .limit(5);
      
      console.log('✅ Query 1 - Dados:', data);
      console.log('✅ Query 1 - Count:', count);
      console.log('✅ Query 1 - Error:', error);
      
      setResults(prev => ({ ...prev, query1: { data, count, error } }));
    } catch (err) {
      console.error('❌ Query 1 - Erro:', err);
      setResults(prev => ({ ...prev, query1: { error: err } }));
    }
  };

  const testQuery2 = async () => {
    console.log('🔍 Testando Query 2: Agendamentos concluídos');
    try {
      const { data, error, count } = await supabase
        .from('appointments')
        .select('*', { count: 'exact' })
        .eq('status', 'concluido')
        .limit(5);
      
      console.log('✅ Query 2 - Dados:', data);
      console.log('✅ Query 2 - Count:', count);
      console.log('✅ Query 2 - Error:', error);
      
      setResults(prev => ({ ...prev, query2: { data, count, error } }));
    } catch (err) {
      console.error('❌ Query 2 - Erro:', err);
      setResults(prev => ({ ...prev, query2: { error: err } }));
    }
  };

  const testQuery3 = async () => {
    console.log('🔍 Testando Query 3: Agendamentos com serviços');
    try {
      const { data, error } = await supabase
        .from('appointments')
        .select(`
          id,
          appointment_date,
          status,
          total_price,
          appointment_services(
            id,
            services(
              id,
              name,
              price
            )
          )
        `)
        .eq('status', 'concluido')
        .limit(3);
      
      console.log('✅ Query 3 - Dados:', data);
      console.log('✅ Query 3 - Error:', error);
      
      setResults(prev => ({ ...prev, query3: { data, error } }));
    } catch (err) {
      console.error('❌ Query 3 - Erro:', err);
      setResults(prev => ({ ...prev, query3: { error: err } }));
    }
  };

  const testQuery4 = async () => {
    console.log('🔍 Testando Query 4: Receita dos últimos 30 dias');
    try {
      const today = new Date();
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(today.getDate() - 30);
      
      const startDate = thirtyDaysAgo.toISOString().split('T')[0];
      const endDate = today.toISOString().split('T')[0];
      
      console.log('📅 Período:', startDate, 'até', endDate);
      
      const { data, error } = await supabase
        .from('appointments')
        .select(`
          appointment_date,
          total_price,
          appointment_services(
            services(price)
          )
        `)
        .gte('appointment_date', startDate)
        .lte('appointment_date', endDate)
        .eq('status', 'concluido');
      
      console.log('✅ Query 4 - Dados:', data);
      console.log('✅ Query 4 - Error:', error);
      
      // Calcular receita total
      let totalRevenue = 0;
      let totalFromServices = 0;
      
      data?.forEach(appointment => {
        totalRevenue += appointment.total_price || 0;
        appointment.appointment_services?.forEach((appointmentService: any) => {
          totalFromServices += appointmentService.services?.price || 0;
        });
      });
      
      console.log('💰 Receita total (total_price):', totalRevenue);
      console.log('💰 Receita total (services):', totalFromServices);
      
      setResults(prev => ({ 
        ...prev, 
        query4: { 
          data, 
          error, 
          totalRevenue, 
          totalFromServices,
          period: `${startDate} até ${endDate}`
        } 
      }));
    } catch (err) {
      console.error('❌ Query 4 - Erro:', err);
      setResults(prev => ({ ...prev, query4: { error: err } }));
    }
  };

  const testQuery5 = async () => {
    console.log('🔍 Testando Query 5: Estrutura das tabelas');
    try {
      // Verificar appointment_services
      const { data: appointmentServices, error: asError } = await supabase
        .from('appointment_services')
        .select('*')
        .limit(3);
      
      // Verificar services
      const { data: services, error: sError } = await supabase
        .from('services')
        .select('*')
        .limit(3);
      
      console.log('✅ Query 5 - Appointment Services:', appointmentServices);
      console.log('✅ Query 5 - Services:', services);
      console.log('✅ Query 5 - AS Error:', asError);
      console.log('✅ Query 5 - S Error:', sError);
      
      setResults(prev => ({ 
        ...prev, 
        query5: { 
          appointmentServices, 
          services, 
          asError, 
          sError 
        } 
      }));
    } catch (err) {
      console.error('❌ Query 5 - Erro:', err);
      setResults(prev => ({ ...prev, query5: { error: err } }));
    }
  };

  const runAllTests = async () => {
    setLoading(true);
    setResults({});
    
    await testQuery1();
    await testQuery2();
    await testQuery3();
    await testQuery4();
    await testQuery5();
    
    setLoading(false);
  };

  return (
    <div className="space-y-4 p-4">
      <Card>
        <CardHeader>
          <CardTitle>Teste das Queries dos Relatórios</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex gap-2 mb-4">
            <Button onClick={runAllTests} disabled={loading}>
              {loading ? 'Testando...' : 'Executar Todos os Testes'}
            </Button>
            <Button onClick={testQuery1} variant="outline" size="sm">Query 1</Button>
            <Button onClick={testQuery2} variant="outline" size="sm">Query 2</Button>
            <Button onClick={testQuery3} variant="outline" size="sm">Query 3</Button>
            <Button onClick={testQuery4} variant="outline" size="sm">Query 4</Button>
            <Button onClick={testQuery5} variant="outline" size="sm">Query 5</Button>
          </div>
          
          <div className="space-y-4">
            {/* Query 1 Results */}
            {results.query1 && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-sm">Query 1: Total de Agendamentos</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    <div>Count: <Badge>{results.query1.count}</Badge></div>
                    {results.query1.error && (
                      <div className="text-red-600">Erro: {JSON.stringify(results.query1.error)}</div>
                    )}
                    {results.query1.data && (
                      <div className="text-sm">
                        Primeiros registros: {results.query1.data.length} encontrados
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            )}
            
            {/* Query 2 Results */}
            {results.query2 && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-sm">Query 2: Agendamentos Concluídos</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    <div>Count: <Badge variant={results.query2.count > 0 ? 'default' : 'destructive'}>
                      {results.query2.count}
                    </Badge></div>
                    {results.query2.error && (
                      <div className="text-red-600">Erro: {JSON.stringify(results.query2.error)}</div>
                    )}
                  </div>
                </CardContent>
              </Card>
            )}
            
            {/* Query 3 Results */}
            {results.query3 && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-sm">Query 3: Agendamentos com Serviços</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    {results.query3.error && (
                      <div className="text-red-600">Erro: {JSON.stringify(results.query3.error)}</div>
                    )}
                    {results.query3.data && (
                      <div className="space-y-1">
                        <div>Agendamentos encontrados: {results.query3.data.length}</div>
                        {results.query3.data.map((appointment: any, index: number) => (
                          <div key={index} className="text-xs p-2 border rounded">
                            <div>ID: {appointment.id} | Data: {appointment.appointment_date}</div>
                            <div>Serviços: {appointment.appointment_services?.length || 0}</div>
                            <div>Total: R$ {appointment.total_price || 0}</div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            )}
            
            {/* Query 4 Results */}
            {results.query4 && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-sm">Query 4: Receita (30 dias)</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    {results.query4.period && <div className="text-sm">Período: {results.query4.period}</div>}
                    {results.query4.error && (
                      <div className="text-red-600">Erro: {JSON.stringify(results.query4.error)}</div>
                    )}
                    {results.query4.data && (
                      <div className="space-y-1">
                        <div>Agendamentos: {results.query4.data.length}</div>
                        <div>Receita (total_price): <Badge>R$ {results.query4.totalRevenue?.toFixed(2)}</Badge></div>
                        <div>Receita (services): <Badge>R$ {results.query4.totalFromServices?.toFixed(2)}</Badge></div>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            )}
            
            {/* Query 5 Results */}
            {results.query5 && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-sm">Query 5: Estrutura das Tabelas</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    <div>Appointment Services: {results.query5.appointmentServices?.length || 0} registros</div>
                    <div>Services: {results.query5.services?.length || 0} registros</div>
                    {(results.query5.asError || results.query5.sError) && (
                      <div className="text-red-600">
                        Erros: {JSON.stringify({ as: results.query5.asError, s: results.query5.sError })}
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default TestReportsQueries;