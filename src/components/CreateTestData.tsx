import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';

const CreateTestData = () => {
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<string[]>([]);
  const { toast } = useToast();

  const addResult = (message: string) => {
    setResults(prev => [...prev, message]);
    console.log(message);
  };

  const createTestData = async () => {
    setLoading(true);
    setResults([]);
    
    try {
      addResult('🚀 Iniciando criação de dados de teste...');
      
      // 1. Verificar se já existem dados
      const { data: existingAppointments } = await supabase
        .from('appointments')
        .select('id')
        .limit(1);
      
      if (existingAppointments && existingAppointments.length > 0) {
        addResult('✅ Dados já existem no banco');
        return;
      }
      
      // 2. Criar cliente de teste
      addResult('👤 Criando cliente de teste...');
      const { data: customer, error: customerError } = await supabase
        .from('customers')
        .insert({
          name: 'João Silva',
          email: 'joao.silva@email.com',
          phone: '(11) 99999-9999'
        })
        .select()
        .single();
      
      if (customerError) {
        addResult(`❌ Erro ao criar cliente: ${customerError.message}`);
        return;
      }
      
      addResult(`✅ Cliente criado: ${customer.name}`);
      
      // 3. Verificar se existe funcionário
      const { data: employees } = await supabase
        .from('employees')
        .select('id')
        .limit(1);
      
      let employeeId;
      if (!employees || employees.length === 0) {
        addResult('👨‍💼 Criando funcionário de teste...');
        const { data: employee, error: employeeError } = await supabase
          .from('employees')
          .insert({
            name: 'Carlos Barbeiro',
            email: 'carlos@barbershop.com',
            phone: '(11) 88888-8888',
            role: 'barbeiro'
          })
          .select()
          .single();
        
        if (employeeError) {
          addResult(`❌ Erro ao criar funcionário: ${employeeError.message}`);
          return;
        }
        
        employeeId = employee.id;
        addResult(`✅ Funcionário criado: ${employee.name}`);
      } else {
        employeeId = employees[0].id;
        addResult('✅ Funcionário existente encontrado');
      }
      
      // 4. Verificar se existe serviço
      const { data: services } = await supabase
        .from('services')
        .select('id, price')
        .limit(1);
      
      let serviceId, servicePrice;
      if (!services || services.length === 0) {
        addResult('✂️ Criando serviço de teste...');
        const { data: service, error: serviceError } = await supabase
          .from('services')
          .insert({
            name: 'Corte de Cabelo',
            description: 'Corte masculino tradicional',
            price: 30.00,
            duration: 30
          })
          .select()
          .single();
        
        if (serviceError) {
          addResult(`❌ Erro ao criar serviço: ${serviceError.message}`);
          return;
        }
        
        serviceId = service.id;
        servicePrice = service.price;
        addResult(`✅ Serviço criado: ${service.name} - R$ ${service.price}`);
      } else {
        serviceId = services[0].id;
        servicePrice = services[0].price;
        addResult('✅ Serviço existente encontrado');
      }
      
      // 5. Criar agendamentos de teste dos últimos 30 dias
      addResult('📅 Criando agendamentos de teste...');
      const appointments = [];
      
      for (let i = 0; i < 15; i++) {
        const date = new Date();
        date.setDate(date.getDate() - i * 2); // A cada 2 dias
        
        const status = i < 10 ? 'concluido' : (i < 12 ? 'agendado' : 'cancelado');
        
        appointments.push({
          customer_id: customer.id,
          employee_id: employeeId,
          appointment_date: date.toISOString().split('T')[0],
          start_time: '10:00',
          end_time: '10:30',
          status: status,
          total_price: status === 'concluido' ? servicePrice : null,
          notes: `Agendamento de teste ${i + 1}`
        });
      }
      
      const { data: createdAppointments, error: appointmentsError } = await supabase
        .from('appointments')
        .insert(appointments)
        .select();
      
      if (appointmentsError) {
        addResult(`❌ Erro ao criar agendamentos: ${appointmentsError.message}`);
        return;
      }
      
      addResult(`✅ ${createdAppointments.length} agendamentos criados`);
      
      // 6. Associar serviços aos agendamentos concluídos
      addResult('🔗 Associando serviços aos agendamentos...');
      const completedAppointments = createdAppointments.filter(apt => apt.status === 'concluido');
      
      const appointmentServices = completedAppointments.map(appointment => ({
        appointment_id: appointment.id,
        service_id: serviceId
      }));
      
      const { error: servicesError } = await supabase
        .from('appointment_services')
        .insert(appointmentServices);
      
      if (servicesError) {
        addResult(`❌ Erro ao associar serviços: ${servicesError.message}`);
        return;
      }
      
      addResult(`✅ Serviços associados a ${appointmentServices.length} agendamentos`);
      
      // 7. Verificar dados criados
      addResult('🔍 Verificando dados criados...');
      
      const { data: finalCheck } = await supabase
        .from('appointments')
        .select(`
          id,
          status,
          total_price,
          appointment_services(
            services(name, price)
          )
        `)
        .eq('status', 'concluido');
      
      const totalRevenue = finalCheck?.reduce((sum, apt) => {
        return sum + (apt.total_price || 0);
      }, 0) || 0;
      
      addResult(`📊 Resumo dos dados criados:`);
      addResult(`   • ${finalCheck?.length || 0} agendamentos concluídos`);
      addResult(`   • Receita total: R$ ${totalRevenue.toFixed(2)}`);
      addResult(`   • 1 cliente criado`);
      addResult(`   • 1 serviço disponível`);
      
      addResult('🎉 Dados de teste criados com sucesso!');
      
      toast({
        title: "Sucesso!",
        description: "Dados de teste criados com sucesso."
      });
      
    } catch (error) {
      console.error('❌ Erro geral:', error);
      addResult(`❌ Erro geral: ${error}`);
      toast({
        title: "Erro",
        description: "Erro ao criar dados de teste.",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6 p-6">
      <Card>
        <CardHeader>
          <CardTitle>Criar Dados de Teste para Relatórios</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <Button 
            onClick={createTestData} 
            disabled={loading}
            className="w-full"
          >
            {loading ? 'Criando dados...' : 'Criar Dados de Teste'}
          </Button>
          
          {results.length > 0 && (
            <div className="bg-gray-50 p-4 rounded-lg max-h-96 overflow-y-auto">
              <h3 className="font-semibold mb-2">Log de Execução:</h3>
              {results.map((result, index) => (
                <div key={index} className="text-sm font-mono mb-1">
                  {result}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default CreateTestData;