import { supabase } from '@/integrations/supabase/client';

export const initializeSalonConfig = async () => {
  try {
    // Verificar se a tabela salon_config existe tentando buscar dados
    const { data, error } = await supabase
      .from('salon_config')
      .select('id')
      .limit(1);

    // Se a tabela não existe (erro PGRST205), mostrar aviso
    if (error && error.code === 'PGRST205') {
      console.warn('Tabela salon_config não encontrada. Usando configurações padrão.');
      console.warn('Para criar a tabela, execute: npx supabase db push (requer Docker Desktop)');
      return false;
    }
    
    // Se não há dados na tabela, inserir configuração padrão
    if (!error && (!data || data.length === 0)) {
      console.log('Inserindo configuração padrão do salão...');
      
      const { error: insertError } = await supabase
        .from('salon_config')
        .insert({
          name: 'Salão Beleza & Estilo',
          address: 'Rua das Flores, 123 - Centro',
          phone: '(11) 99999-9999',
          email: 'contato@salao.com',
          opening_hours: {
            segunda: { open: '09:00', close: '18:00', closed: false },
            terca: { open: '09:00', close: '18:00', closed: false },
            quarta: { open: '09:00', close: '18:00', closed: false },
            quinta: { open: '09:00', close: '18:00', closed: false },
            sexta: { open: '09:00', close: '18:00', closed: false },
            sabado: { open: '09:00', close: '16:00', closed: false },
            domingo: { open: '09:00', close: '16:00', closed: true }
          },
          allow_online_booking: true,
          require_confirmation: false,
          cancelation_policy: 'Cancelamentos até 2 horas antes do agendamento.',
          loyalty_points_per_real: 1,
          low_stock_alert: true,
          low_stock_threshold: 10
        });
      
      if (insertError) {
        console.error('Erro ao inserir configuração padrão:', insertError);
        return false;
      }
      
      console.log('Configuração padrão inserida com sucesso!');
    }
    
    return true;
  } catch (error) {
    console.error('Erro ao inicializar configurações do salão:', error);
    return false;
  }
};