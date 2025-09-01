import React, { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

const DebugAppointments = () => {
  const { user } = useAuth();
  const [debugInfo, setDebugInfo] = useState<any>({});
  const [loading, setLoading] = useState(false);

  const runDebugTests = async () => {
    setLoading(true);
    const results: any = {};

    try {
      // 1. Verificar usuário logado
      results.user = {
        email: user?.email,
        id: user?.id,
        fullUser: user
      };

      // 2. Buscar cliente pelo email
      if (user?.email) {
        const { data: customerData, error: customerError } = await supabase
          .from('customers')
          .select('*')
          .eq('email', user.email);

        results.customerSearch = {
          data: customerData,
          error: customerError,
          count: customerData?.length || 0
        };

        // 3. Se encontrou cliente, buscar agendamentos
        if (customerData && customerData.length > 0) {
          const customerId = customerData[0].id;
          
          const { data: appointmentsData, error: appointmentsError } = await supabase
            .from('appointments')
            .select(`
              id, appointment_date, start_time, status, notes, created_at,
              customers(name, phone, email),
              employees(name),
              appointment_services(
                services(id, name, price, duration_minutes)
              )
            `)
            .eq('customer_id', customerId)
            .order('created_at', { ascending: false });

          results.appointmentsSearch = {
            customerId,
            data: appointmentsData,
            error: appointmentsError,
            count: appointmentsData?.length || 0
          };
        }
      }

      // 4. Verificar total de agendamentos na tabela
      const { count: totalAppointments } = await supabase
        .from('appointments')
        .select('*', { count: 'exact', head: true });

      results.totalAppointments = totalAppointments;

      // 5. Verificar total de clientes na tabela
      const { count: totalCustomers } = await supabase
        .from('customers')
        .select('*', { count: 'exact', head: true });

      results.totalCustomers = totalCustomers;

      // 6. Buscar alguns agendamentos recentes para verificar estrutura
      const { data: recentAppointments } = await supabase
        .from('appointments')
        .select(`
          id, appointment_date, start_time, status,
          customers(name, email),
          appointment_services(services(name))
        `)
        .order('created_at', { ascending: false })
        .limit(3);

      results.recentAppointments = recentAppointments;

    } catch (error) {
      results.error = error;
    }

    setDebugInfo(results);
    setLoading(false);
  };

  return (
    <Card className="w-full max-w-4xl mx-auto">
      <CardHeader>
        <CardTitle>Debug - Agendamentos</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <Button onClick={runDebugTests} disabled={loading}>
          {loading ? 'Executando testes...' : 'Executar Debug'}
        </Button>
        
        {Object.keys(debugInfo).length > 0 && (
          <div className="bg-gray-100 p-4 rounded-lg">
            <h3 className="font-bold mb-2">Resultados do Debug:</h3>
            <pre className="text-xs overflow-auto max-h-96">
              {JSON.stringify(debugInfo, null, 2)}
            </pre>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default DebugAppointments;