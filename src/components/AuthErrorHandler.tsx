import React, { useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { AlertTriangle, RefreshCw } from 'lucide-react';

interface AuthErrorHandlerProps {
  children: React.ReactNode;
}

export const AuthErrorHandler: React.FC<AuthErrorHandlerProps> = ({ children }) => {
  const { toast } = useToast();
  const [authError, setAuthError] = React.useState<string | null>(null);
  const [isRetrying, setIsRetrying] = React.useState(false);

  useEffect(() => {
    // Listen for auth errors
    const handleAuthError = (error: any) => {
      if (error?.message?.includes('Invalid Refresh Token') || 
          error?.message?.includes('Refresh Token Not Found')) {
        setAuthError('Sua sessão expirou. Por favor, faça login novamente.');
      } else if (error?.message?.includes('JWT expired')) {
        setAuthError('Token de acesso expirado. Tentando renovar...');
        handleRetry();
      }
    };

    // Monitor auth state changes for errors
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        if (event === 'SIGNED_OUT' && !session) {
          // Clear any auth errors when signed out
          setAuthError(null);
        }
      }
    );

    // Global error handler for Supabase operations
    const originalFetch = window.fetch;
    window.fetch = async (...args) => {
      try {
        const response = await originalFetch(...args);
        
        if (!response.ok && response.status === 401) {
          const errorData = await response.clone().json().catch(() => null);
          if (errorData?.message?.includes('Invalid Refresh Token')) {
            handleAuthError(errorData);
          }
        }
        
        return response;
      } catch (error) {
        return originalFetch(...args);
      }
    };

    return () => {
      subscription.unsubscribe();
      window.fetch = originalFetch;
    };
  }, []);

  const handleRetry = async () => {
    setIsRetrying(true);
    try {
      // Try to refresh the session
      const { data, error } = await supabase.auth.refreshSession();
      
      if (error) {
        // If refresh fails, sign out and clear error
        await supabase.auth.signOut();
        setAuthError('Sessão expirada. Redirecionando para login...');
        
        setTimeout(() => {
          window.location.href = '/auth';
        }, 2000);
      } else {
        // Success - clear error
        setAuthError(null);
        toast({
          title: "Sucesso",
          description: "Sessão renovada com sucesso!",
        });
      }
    } catch (error) {
      console.error('Error retrying auth:', error);
      setAuthError('Erro ao renovar sessão. Faça login novamente.');
    } finally {
      setIsRetrying(false);
    }
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    setAuthError(null);
    window.location.href = '/auth';
  };

  if (authError) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-rose-50 to-purple-50 p-4">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <div className="mx-auto w-12 h-12 bg-red-100 rounded-full flex items-center justify-center mb-4">
              <AlertTriangle className="h-6 w-6 text-red-600" />
            </div>
            <CardTitle className="text-red-800">Erro de Autenticação</CardTitle>
            <CardDescription className="text-red-600">
              {authError}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Button 
              onClick={handleRetry} 
              disabled={isRetrying}
              className="w-full"
              variant="outline"
            >
              {isRetrying ? (
                <>
                  <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                  Tentando renovar...
                </>
              ) : (
                <>
                  <RefreshCw className="mr-2 h-4 w-4" />
                  Tentar Novamente
                </>
              )}
            </Button>
            <Button 
              onClick={handleSignOut}
              className="w-full"
              variant="default"
            >
              Fazer Login
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return <>{children}</>;
};

export default AuthErrorHandler;