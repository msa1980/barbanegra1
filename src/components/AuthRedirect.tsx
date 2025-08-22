import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';

interface AuthRedirectProps {
  children: React.ReactNode;
}

export default function AuthRedirect({ children }: AuthRedirectProps) {
  const { user, loading } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    const handleRedirect = async () => {
      // Se ainda está carregando ou não há usuário, não faz nada
      if (loading || !user) return;

      // Verifica se o usuário está na página de auth
      const currentPath = window.location.pathname;
      if (currentPath === '/auth') {
        try {
          // Verifica se o usuário existe na tabela customers
          const { data: customer, error } = await supabase
            .from('customers')
            .select('id')
            .eq('email', user.email)
            .single();

          if (!error && customer) {
            // Usuário é um cliente público - redireciona para página de agendamento
            navigate('/enhanced-booking', { replace: true });
          } else {
            // Usuário é administrador - redireciona para dashboard
            navigate('/dashboard', { replace: true });
          }
        } catch (error) {
          console.error('Erro ao verificar tipo de usuário:', error);
          // Em caso de erro, assume que é administrador
          navigate('/dashboard', { replace: true });
        }
      }
    };

    handleRedirect();
  }, [user, loading, navigate]);

  return <>{children}</>;
}