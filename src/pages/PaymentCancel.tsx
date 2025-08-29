import { useEffect } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { XCircle, ArrowLeft, Home, RefreshCw, CreditCard } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import AsaasPaymentButton from '@/components/AsaasPaymentButton';

export default function PaymentCancel() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { user, userType } = useAuth();
  
  const sessionId = searchParams.get('session_id');

  useEffect(() => {
    // Log para debug
    console.log('PaymentCancel - sessionId:', sessionId);
  }, [sessionId]);

  const handleTryAgain = () => {
    navigate('/admin-login');
  };

  const handleGoHome = () => {
    navigate('/');
  };

  return (
    <div className="min-h-screen relative overflow-hidden">
      {/* Professional background */}
      <div className="absolute inset-0 bg-gradient-to-br from-red-50 via-rose-50 to-pink-100"></div>
      
      {/* Subtle floating elements */}
      <div className="absolute top-10 sm:top-20 left-5 sm:left-10 w-16 sm:w-24 h-16 sm:h-24 bg-red-200/20 rounded-full blur-xl animate-pulse"></div>
      <div className="absolute top-20 sm:top-40 right-10 sm:right-20 w-20 sm:w-32 h-20 sm:h-32 bg-rose-200/15 rounded-full blur-2xl animate-bounce" style={{animationDuration: '4s'}}></div>
      <div className="absolute bottom-10 sm:bottom-20 left-10 sm:left-20 w-12 sm:w-20 h-12 sm:h-20 bg-pink-200/25 rounded-full blur-lg animate-pulse" style={{animationDelay: '2s'}}></div>
      
      {/* Back to home button */}
      <div className="absolute top-4 left-4 z-20">
        <Link to="/" className="flex items-center gap-2 text-gray-600 hover:text-red-600 transition-colors duration-300">
          <Home className="h-4 w-4" />
          <span className="text-sm">Voltar ao início</span>
        </Link>
      </div>
      
      <div className="relative z-10 min-h-screen flex items-center justify-center p-3 sm:p-4">
        <Card className="w-full max-w-sm sm:max-w-md bg-white/95 backdrop-blur-lg shadow-2xl border border-gray-200/50">
          <CardHeader className="text-center pb-6 sm:pb-8 px-4 sm:px-6">
            <div className="flex justify-center mb-4 sm:mb-6">
              <div className="relative">
                <div className="absolute inset-0 bg-gradient-to-r from-red-500 to-rose-600 rounded-full blur-lg opacity-20"></div>
                <div className="relative p-3 sm:p-4 bg-gradient-to-r from-red-600 to-rose-700 rounded-full shadow-lg">
                  <XCircle className="h-6 w-6 sm:h-8 sm:w-8 text-white" />
                </div>
              </div>
            </div>
            <CardTitle className="text-2xl sm:text-3xl font-bold bg-gradient-to-r from-red-700 to-rose-700 bg-clip-text text-transparent mb-2">
              Pagamento Cancelado
            </CardTitle>
            <CardDescription className="text-gray-600 text-sm sm:text-base px-2">
              O pagamento não foi processado
            </CardDescription>
          </CardHeader>
          
          <CardContent className="px-4 sm:px-8 pb-6 sm:pb-8">
            <div className="space-y-4 sm:space-y-6">
              {/* Cancel message */}
              <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-center">
                <XCircle className="h-8 w-8 text-red-600 mx-auto mb-2" />
                <h3 className="font-semibold text-red-800 mb-1">Pagamento Não Processado</h3>
                <p className="text-sm text-red-700">
                  Seu pagamento foi cancelado ou não pôde ser processado. Nenhuma cobrança foi realizada.
                </p>
              </div>
              
              {/* Possible reasons */}
              <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
                <h4 className="font-medium text-gray-800 mb-2">Possíveis motivos:</h4>
                <ul className="space-y-1 text-sm text-gray-600">
                  <li className="flex items-start gap-2">
                    <span className="text-gray-400 mt-1">•</span>
                    <span>Pagamento cancelado pelo usuário</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-gray-400 mt-1">•</span>
                    <span>Problemas com o método de pagamento</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-gray-400 mt-1">•</span>
                    <span>Sessão de pagamento expirada</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-gray-400 mt-1">•</span>
                    <span>Erro temporário no processamento</span>
                  </li>
                </ul>
              </div>
              
              {/* Action buttons */}
              <div className="space-y-3">
                <Button 
                  onClick={handleTryAgain}
                  className="w-full py-2.5 sm:py-3 bg-gradient-to-r from-blue-600 to-indigo-700 hover:from-blue-700 hover:to-indigo-800 text-white font-semibold rounded-xl shadow-lg hover:shadow-xl transform transition-all duration-300 hover:scale-105 text-sm sm:text-base"
                >
                  <div className="flex items-center gap-2">
                    <RefreshCw className="h-4 w-4" />
                    <span>Tentar Novamente</span>
                  </div>
                </Button>
                
                <Button 
                  variant="outline"
                  onClick={handleGoHome}
                  className="w-full py-2.5 sm:py-3 border-2 border-gray-300 hover:border-blue-500 text-gray-700 hover:text-blue-700 font-medium rounded-xl transition-all duration-300 text-sm sm:text-base"
                >
                  <div className="flex items-center gap-2">
                    <ArrowLeft className="h-4 w-4" />
                    <span>Voltar ao Início</span>
                  </div>
                </Button>
              </div>
              
              {/* Payment info */}
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 text-xs text-blue-700">
                <div className="flex items-center gap-2 mb-1">
                  <CreditCard className="h-3 w-3" />
                  <span className="font-medium">Informação sobre Pagamento</span>
                </div>
                <p>Valor: R$ 50,00 (mensal) - Acesso completo ao sistema administrativo</p>
              </div>
              
              {/* Support info */}
              <div className="text-center pt-4 border-t border-gray-200">
                <p className="text-xs text-gray-500 mb-1">Precisa de ajuda?</p>
                <p className="text-xs text-gray-600">
                  Entre em contato conosco se continuar tendo problemas com o pagamento.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
      
      {/* Botão flutuante de pagamento para usuários logados */}
      {user && (userType === 'admin' || userType === 'superadmin') && (
        <AsaasPaymentButton />
      )}
    </div>
  );
}