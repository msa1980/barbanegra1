import { useEffect } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { CheckCircle, ArrowRight, Home } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { markPaymentAsCompleted } from '@/api/asaas';

export default function PaymentSuccess() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { user, userType, checkPaymentStatus } = useAuth();
  const { toast } = useToast();
  
  const sessionId = searchParams.get('session_id');

  useEffect(() => {
    const handlePaymentSuccess = async () => {
      if (sessionId && user?.id) {
        try {
          // Marcar pagamento como concluído
          await markPaymentAsCompleted(sessionId, user.id);
          
          // Atualizar status do pagamento no contexto
          await checkPaymentStatus();
          
          toast({
            title: "Pagamento Confirmado!",
            description: "Seu acesso foi renovado com sucesso.",
          });
        } catch (error) {
          console.error('Erro ao processar sucesso do pagamento:', error);
        }
      } else {
        navigate('/admin-login', { replace: true });
      }
    };

    handlePaymentSuccess();
  }, [sessionId, user?.id, checkPaymentStatus, navigate, toast]);

  const handleGoToDashboard = () => {
    if (user && (userType === 'admin' || userType === 'superadmin')) {
      navigate('/dashboard');
    } else {
      navigate('/admin-login');
    }
  };

  return (
    <div className="min-h-screen relative overflow-hidden">
      {/* Professional background */}
      <div className="absolute inset-0 bg-gradient-to-br from-green-50 via-emerald-50 to-teal-100"></div>
      
      {/* Subtle floating elements */}
      <div className="absolute top-10 sm:top-20 left-5 sm:left-10 w-16 sm:w-24 h-16 sm:h-24 bg-green-200/20 rounded-full blur-xl animate-pulse"></div>
      <div className="absolute top-20 sm:top-40 right-10 sm:right-20 w-20 sm:w-32 h-20 sm:h-32 bg-emerald-200/15 rounded-full blur-2xl animate-bounce" style={{animationDuration: '4s'}}></div>
      <div className="absolute bottom-10 sm:bottom-20 left-10 sm:left-20 w-12 sm:w-20 h-12 sm:h-20 bg-teal-200/25 rounded-full blur-lg animate-pulse" style={{animationDelay: '2s'}}></div>
      
      {/* Back to home button */}
      <div className="absolute top-4 left-4 z-20">
        <Link to="/" className="flex items-center gap-2 text-gray-600 hover:text-green-600 transition-colors duration-300">
          <Home className="h-4 w-4" />
          <span className="text-sm">Voltar ao início</span>
        </Link>
      </div>
      
      <div className="relative z-10 min-h-screen flex items-center justify-center p-3 sm:p-4">
        <Card className="w-full max-w-sm sm:max-w-md bg-white/95 backdrop-blur-lg shadow-2xl border border-gray-200/50">
          <CardHeader className="text-center pb-6 sm:pb-8 px-4 sm:px-6">
            <div className="flex justify-center mb-4 sm:mb-6">
              <div className="relative">
                <div className="absolute inset-0 bg-gradient-to-r from-green-500 to-emerald-600 rounded-full blur-lg opacity-20"></div>
                <div className="relative p-3 sm:p-4 bg-gradient-to-r from-green-600 to-emerald-700 rounded-full shadow-lg">
                  <CheckCircle className="h-6 w-6 sm:h-8 sm:w-8 text-white" />
                </div>
              </div>
            </div>
            <CardTitle className="text-2xl sm:text-3xl font-bold bg-gradient-to-r from-green-700 to-emerald-700 bg-clip-text text-transparent mb-2">
              Pagamento Confirmado!
            </CardTitle>
            <CardDescription className="text-gray-600 text-sm sm:text-base px-2">
              Seu acesso ao sistema foi renovado com sucesso
            </CardDescription>
          </CardHeader>
          
          <CardContent className="px-4 sm:px-8 pb-6 sm:pb-8">
            <div className="space-y-4 sm:space-y-6">
              {/* Success message */}
              <div className="bg-green-50 border border-green-200 rounded-lg p-4 text-center">
                <CheckCircle className="h-8 w-8 text-green-600 mx-auto mb-2" />
                <h3 className="font-semibold text-green-800 mb-1">Pagamento Processado</h3>
                <p className="text-sm text-green-700">
                  Seu pagamento de R$ 50,00 foi processado com sucesso. Seu acesso ao sistema administrativo foi renovado.
                </p>
              </div>
              
              {/* Payment details */}
              <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
                <h4 className="font-medium text-gray-800 mb-2">Detalhes do Pagamento</h4>
                <div className="space-y-1 text-sm text-gray-600">
                  <div className="flex justify-between">
                    <span>Valor:</span>
                    <span className="font-medium">R$ 50,00</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Status:</span>
                    <span className="font-medium text-green-600">Confirmado</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Válido até:</span>
                    <span className="font-medium">{new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toLocaleDateString('pt-BR')}</span>
                  </div>
                  {sessionId && (
                    <div className="flex justify-between">
                      <span>ID da Sessão:</span>
                      <span className="font-mono text-xs">{sessionId.substring(0, 20)}...</span>
                    </div>
                  )}
                </div>
              </div>
              
              {/* Action buttons */}
              <div className="space-y-3">
                <Button 
                  onClick={handleGoToDashboard}
                  className="w-full py-2.5 sm:py-3 bg-gradient-to-r from-green-600 to-emerald-700 hover:from-green-700 hover:to-emerald-800 text-white font-semibold rounded-xl shadow-lg hover:shadow-xl transform transition-all duration-300 hover:scale-105 text-sm sm:text-base"
                >
                  <div className="flex items-center gap-2">
                    <span>Acessar Sistema</span>
                    <ArrowRight className="h-4 w-4" />
                  </div>
                </Button>
                
                <Button 
                  variant="outline"
                  onClick={() => navigate('/admin-login')}
                  className="w-full py-2.5 sm:py-3 border-2 border-gray-300 hover:border-green-500 text-gray-700 hover:text-green-700 font-medium rounded-xl transition-all duration-300 text-sm sm:text-base"
                >
                  Voltar ao Login
                </Button>
              </div>
              
              {/* Support info */}
              <div className="text-center pt-4 border-t border-gray-200">
                <p className="text-xs text-gray-500 mb-1">Precisa de ajuda?</p>
                <p className="text-xs text-gray-600">
                  Entre em contato conosco se tiver alguma dúvida sobre seu pagamento.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}