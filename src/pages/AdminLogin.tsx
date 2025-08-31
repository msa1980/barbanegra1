import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useNavigate, Link, useSearchParams } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { Shield, Lock, Mail, ArrowLeft, Users, BarChart3, AlertTriangle, CreditCard } from 'lucide-react';
import LoginPaymentButton from '@/components/LoginPaymentButton';
import { saveApprovedMercadoPagoPayment } from '@/api/monthlyFeePayments';
import { checkMercadoPagoPaymentStatus } from '@/api/mercadopago';


export default function AdminLogin() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [processingPayment, setProcessingPayment] = useState(false);
  const { user, userType, paymentStatus, daysRemaining, signIn, checkPaymentStatus } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  // Processar retorno do pagamento do Mercado Pago
  useEffect(() => {
    const paymentStatus = searchParams.get('payment_status');
    const source = searchParams.get('source');
    const paymentId = searchParams.get('payment_id');
    const collectionId = searchParams.get('collection_id');
    const collectionStatus = searchParams.get('collection_status');
    const autoRedirect = searchParams.get('auto_redirect');
    
    if (source === 'mercadopago' && (paymentId || collectionId)) {
      console.log('🔄 Retorno do Mercado Pago detectado:', {
        paymentStatus,
        paymentId: paymentId || collectionId,
        collectionStatus,
        autoRedirect
      });
      
      handleMercadoPagoReturn({
        paymentStatus,
        paymentId: paymentId || collectionId,
        collectionStatus
      });
    }
  }, [searchParams]);

  const handleMercadoPagoReturn = async (params: {
    paymentStatus: string | null;
    paymentId: string;
    collectionStatus: string | null;
  }) => {
    setProcessingPayment(true);
    
    // Mostrar toast de boas-vindas
    toast({
      title: "Retorno do Mercado Pago",
      description: "Processando seu pagamento, aguarde...",
      variant: "default",
    });
    
    try {
      console.log('🔄 Processando retorno do Mercado Pago:', params);
      
      // Verificar o status real do pagamento na API do Mercado Pago
      const paymentData = await checkMercadoPagoPaymentStatus(params.paymentId);
      
      if (paymentData.status === 'approved') {
        // Verificar se o usuário está logado
        if (!user?.email) {
          throw new Error('Usuário não está logado ou email não disponível');
        }

        // Salvar o pagamento no banco de dados
        console.log('💾 Tentando salvar pagamento no banco de dados...');
        const saveResult = await saveApprovedMercadoPagoPayment({
          user_id: user.id || `user_${user.email}`,
          user_email: user.email,
          amount: paymentData.transaction_amount,
          payment_method: 'mercadopago',
          status: 'completed',
          transaction_id: paymentData.id,
          payment_date: paymentData.date_approved || paymentData.date_created,
          expires_at: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString() // 30 dias
        });
        
        if (!saveResult.success) {
          const errorMsg = saveResult.error || 'Falha ao salvar pagamento no banco de dados';
          console.error('❌ Erro ao salvar pagamento:', errorMsg);
          throw new Error(`Falha ao salvar pagamento: ${errorMsg}`);
        }
        
        console.log('✅ Pagamento salvo com sucesso no banco de dados');
        
        // Atualizar o status de pagamento no contexto
        await checkPaymentStatus();
        
        toast({
          title: "Pagamento Aprovado!",
          description: "Sua mensalidade foi processada com sucesso. Acesso liberado!",
          variant: "default",
        });
        
        // Limpar os parâmetros da URL
        navigate('/admin-login', { replace: true });
        
      } else if (paymentData.status === 'pending') {
        toast({
          title: "Pagamento Pendente",
          description: "Seu pagamento está sendo processado. Aguarde a confirmação.",
          variant: "default",
        });
        
        // Limpar os parâmetros da URL
        navigate('/admin-login', { replace: true });
        
      } else {
        toast({
          title: "Pagamento Não Aprovado",
          description: "Houve um problema com seu pagamento. Tente novamente.",
          variant: "destructive",
        });
        
        // Limpar os parâmetros da URL
        navigate('/admin-login', { replace: true });
      }
      
    } catch (error) {
      console.error('Erro ao processar retorno do Mercado Pago:', error);
      toast({
        title: "Erro no Processamento",
        description: "Não foi possível verificar o status do pagamento. Tente novamente.",
        variant: "destructive",
      });
      
      // Limpar os parâmetros da URL
      navigate('/admin-login', { replace: true });
    } finally {
      setProcessingPayment(false);
    }
  };

  // Redirecionar administradores para dashboard
  useEffect(() => {
    console.log('AdminLogin useEffect - user:', user?.email, 'userType:', userType, 'paymentStatus:', paymentStatus);
    // Aguarda o userType ser definido (não null) antes de redirecionar
    if (user && userType !== null) {
      console.log('Redirecionando usuário:', userType);
      if (userType === 'admin') {
        // Funcionários regulares podem acessar diretamente
        navigate('/dashboard', { replace: true });
      } else if (userType === 'superadmin') {
        // Apenas o Administrador precisa verificar pagamento
        if (paymentStatus === 'valid') {
          navigate('/dashboard', { replace: true });
        } else if (paymentStatus === 'expired') {
          toast({
            title: "Pagamento Necessário",
            description: "Seu acesso expirou. Realize o pagamento para continuar.",
            variant: "destructive",
          });
        }
        // Se paymentStatus for 'loading', aguarda a verificação
      } else if (userType === 'customer') {
        // Se um cliente tentar acessar área admin, redirecionar para área pública
        navigate('/public-login', { replace: true });
        toast({
          title: "Acesso Negado",
          description: "Esta área é restrita a funcionários do salão.",
          variant: "destructive",
        });
      }
    }
  }, [user, userType, paymentStatus, navigate, toast]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    console.log('AdminLogin: Iniciando processo de login para:', email);

    try {
      const { error } = await signIn(email, password);
      console.log('AdminLogin: Resultado do signIn - error:', error);

      if (error) {
        console.log('AdminLogin: Erro de autenticação:', error.message);
        toast({
          title: "Erro de Autenticação",
          description: error.message,
          variant: "destructive",
        });
      } else {
        console.log('AdminLogin: Login realizado com sucesso!');
        toast({
          title: "Acesso Autorizado",
          description: "Login administrativo realizado com sucesso!",
        });
      }
    } catch (error) {
      console.log('AdminLogin: Erro capturado no catch:', error);
      toast({
        title: "Erro",
        description: "Falha na autenticação. Verifique suas credenciais.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen relative overflow-hidden">
      {/* Professional background */}
      <div className="absolute inset-0 bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100"></div>
      
      {/* Subtle floating elements */}
      <div className="absolute top-10 sm:top-20 left-5 sm:left-10 w-16 sm:w-24 h-16 sm:h-24 bg-blue-200/20 rounded-full blur-xl animate-pulse"></div>
      <div className="absolute top-20 sm:top-40 right-10 sm:right-20 w-20 sm:w-32 h-20 sm:h-32 bg-indigo-200/15 rounded-full blur-2xl animate-bounce" style={{animationDuration: '4s'}}></div>
      <div className="absolute bottom-10 sm:bottom-20 left-10 sm:left-20 w-12 sm:w-20 h-12 sm:h-20 bg-slate-200/25 rounded-full blur-lg animate-pulse" style={{animationDelay: '2s'}}></div>
      
      {/* Back to home button */}
      <div className="absolute top-4 left-4 z-20">
        <Link to="/" className="flex items-center gap-2 text-gray-600 hover:text-blue-600 transition-colors duration-300">
          <ArrowLeft className="h-4 w-4" />
          <span className="text-sm">Voltar ao início</span>
        </Link>
      </div>
      
      <div className="relative z-10 min-h-screen flex items-center justify-center p-3 sm:p-4">
        <Card className="w-full max-w-sm sm:max-w-md bg-white/95 backdrop-blur-lg shadow-2xl border border-gray-200/50">
          <CardHeader className="text-center pb-6 sm:pb-8 px-4 sm:px-6">
            <div className="flex justify-center mb-4 sm:mb-6">
              <div className="relative">
                <div className="absolute inset-0 bg-gradient-to-r from-blue-500 to-indigo-600 rounded-full blur-lg opacity-20"></div>
                <div className="relative p-3 sm:p-4 bg-gradient-to-r from-blue-600 to-indigo-700 rounded-full shadow-lg">
                  <Shield className="h-6 w-6 sm:h-8 sm:w-8 text-white" />
                </div>
              </div>
            </div>
            <CardTitle className="text-2xl sm:text-3xl font-bold bg-gradient-to-r from-blue-700 to-indigo-700 bg-clip-text text-transparent mb-2">
              Área Administrativa
            </CardTitle>
            <CardDescription className="text-gray-600 text-sm sm:text-base px-2">
              Acesso restrito para funcionários e gerentes
            </CardDescription>
            
            {/* Status do processamento de pagamento */}
            {processingPayment && (
              <div className="mt-4">
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 text-xs text-blue-700">
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 border-2 border-blue-600/30 border-t-blue-600 rounded-full animate-spin"></div>
                    <span className="font-medium">Processando pagamento...</span>
                  </div>
                  <p className="mt-1">Verificando o status do seu pagamento no Mercado Pago.</p>
                </div>
              </div>
            )}
            
            {/* Status do pagamento apenas para o Administrador */}
            {!processingPayment && user && userType === 'superadmin' && (
              <div className="mt-4">
                {paymentStatus === 'loading' && (
                  <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3 text-xs text-yellow-700">
                    <div className="flex items-center gap-2">
                      <div className="w-3 h-3 border-2 border-yellow-600/30 border-t-yellow-600 rounded-full animate-spin"></div>
                      <span className="font-medium">Verificando pagamento...</span>
                    </div>
                  </div>
                )}
                {paymentStatus === 'expired' && (
                  <div className="bg-red-50 border border-red-200 rounded-lg p-3 text-xs text-red-700">
                    <div className="flex items-center gap-2 mb-2">
                      <AlertTriangle className="h-3 w-3" />
                      <span className="font-medium">Pagamento Necessário</span>
                    </div>
                    <p className="mb-2">Seu acesso ao sistema expirou. Realize o pagamento para continuar usando o sistema.</p>
                    <div className="flex items-center gap-1 text-xs">
                      <CreditCard className="h-3 w-3" />
                      <span>Use o botão de pagamento abaixo</span>
                    </div>
                  </div>
                )}
                {paymentStatus === 'valid' && (
                  <div className="bg-green-50 border border-green-200 rounded-lg p-3 text-xs text-green-700">
                    <div className="flex items-center gap-2">
                      <Shield className="h-3 w-3" />
                      <span className="font-medium">Acesso Ativo</span>
                    </div>
                    <p>Seu pagamento está em dia. Redirecionando...</p>
                  </div>
                )}
              </div>
            )}
          </CardHeader>
          <CardContent className="px-4 sm:px-8 pb-6 sm:pb-8">
            <form onSubmit={handleSubmit} className="space-y-4 sm:space-y-6">
              <div className="space-y-2">
                <Label htmlFor="email" className="text-gray-700 font-medium flex items-center gap-2 text-sm sm:text-base">
                  <Mail className="h-3 w-3 sm:h-4 sm:w-4 text-blue-600" />
                  Email Corporativo *
                </Label>
                <Input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="funcionario@salao.com"
                  required
                  className="pl-3 sm:pl-4 pr-3 sm:pr-4 py-2.5 sm:py-3 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-100 transition-all duration-300 bg-white/80 backdrop-blur-sm hover:bg-white/95 text-sm sm:text-base"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="password" className="text-gray-700 font-medium flex items-center gap-2 text-sm sm:text-base">
                  <Lock className="h-3 w-3 sm:h-4 sm:w-4 text-blue-600" />
                  Senha *
                </Label>
                <Input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Sua senha administrativa"
                  required
                  className="pl-3 sm:pl-4 pr-3 sm:pr-4 py-2.5 sm:py-3 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-100 transition-all duration-300 bg-white/80 backdrop-blur-sm hover:bg-white/95 text-sm sm:text-base"
                />
              </div>
              
              {/* Security notice */}
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 text-xs text-blue-700">
                <div className="flex items-center gap-2 mb-1">
                  <Shield className="h-3 w-3" />
                  <span className="font-medium">Acesso Seguro</span>
                </div>
                <p>Esta área é monitorada e restrita a funcionários autorizados.</p>
              </div>
              
              <Button 
                type="submit" 
                className="w-full py-2.5 sm:py-3 bg-gradient-to-r from-blue-600 to-indigo-700 hover:from-blue-700 hover:to-indigo-800 text-white font-semibold rounded-xl shadow-lg hover:shadow-xl transform transition-all duration-300 hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none text-sm sm:text-base" 
                disabled={loading || processingPayment || (user && userType === 'superadmin' && paymentStatus === 'expired')}
              >
                {loading ? (
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 sm:w-4 sm:h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                    <span className="text-sm sm:text-base">Autenticando...</span>
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    <Shield className="h-3 w-3 sm:h-4 sm:w-4" />
                    <span className="text-sm sm:text-base">Acessar Sistema</span>
                  </div>
                )}
              </Button>
            </form>
            
            {/* Botão de pagamento apenas para o Administrador com acesso expirado */}
            {user && userType === 'superadmin' && paymentStatus === 'expired' && (
              <LoginPaymentButton 
                onPaymentSuccess={() => {
                  // Recarregar a página para atualizar o status
                  window.location.reload();
                }}
              />
            )}
            
            {/* Payment Status and Days Remaining */}
            {paymentStatus === 'valid' && daysRemaining > 0 && (
              <div className="mt-6 pt-4 border-t border-gray-200">
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 text-center">
                  <div className="flex items-center justify-center gap-2 mb-2">
                    <Shield className="h-4 w-4 text-blue-600" />
                    <span className="font-semibold text-blue-800">Status do Pagamento</span>
                  </div>
                  <div className="text-2xl font-bold text-blue-900 mb-1">
                    {daysRemaining} dias
                  </div>
                  <p className="text-sm text-blue-700">
                    restantes até o vencimento
                  </p>
                  {daysRemaining <= 7 && (
                    <div className="mt-3">
                      <Button 
                        size="sm" 
                        className="bg-yellow-500 hover:bg-yellow-600 text-white"
                        onClick={() => navigate('/payment-checkout')}
                      >
                        <CreditCard className="h-3 w-3 mr-1" />
                        Renovar Agora
                      </Button>
                    </div>
                  )}
                </div>
              </div>
            )}
            
            {/* Features preview */}
            <div className="mt-6 pt-4 border-t border-gray-200">
              <p className="text-xs text-gray-500 text-center mb-3">Recursos disponíveis:</p>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="flex items-center gap-2 text-gray-600">
                  <Users className="h-3 w-3 text-blue-500" />
                  <span>Gestão de Clientes</span>
                </div>
                <div className="flex items-center gap-2 text-gray-600">
                  <BarChart3 className="h-3 w-3 text-blue-500" />
                  <span>Relatórios</span>
                </div>
              </div>
            </div>
            
            {/* Link para login público */}
            <div className="text-center pt-4 border-t border-gray-200 mt-4">
              <p className="text-xs text-gray-500 mb-2">Você é cliente?</p>
              <Link 
                to="/public-login" 
                className="text-xs text-rose-600 hover:text-rose-700 underline transition-colors duration-300"
              >
                Acesse a área do cliente
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
      

    </div>
  );
}