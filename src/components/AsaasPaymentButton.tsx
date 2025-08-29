import React, { useState, useEffect } from 'react';
import { CreditCard, Loader2, X, Calendar, AlertTriangle, CheckCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { createCheckoutSession } from '../api/asaas';
import { useAuth } from '../contexts/AuthContext';

interface AsaasPaymentButtonProps {
  amount?: number;
  onSuccess?: () => void;
  onError?: (error: string) => void;
  className?: string;
}

export default function AsaasPaymentButton({ 
  amount = 5000, // R$ 50,00 em centavos
  onSuccess,
  onError,
  className = '' 
}: AsaasPaymentButtonProps) {
  const [loading, setLoading] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [paymentStatus, setPaymentStatus] = useState<'idle' | 'processing' | 'success' | 'error'>('idle');
  const [daysRemaining, setDaysRemaining] = useState<number | null>(null);
  const { user } = useAuth();
  
  // Verificar status do pagamento e calcular dias restantes
  useEffect(() => {
    const checkPaymentStatus = () => {
      const userId = user?.id || 'demo_user';
      const paymentData = localStorage.getItem(`payment_${userId}`);
      
      if (paymentData) {
        try {
          const payment = JSON.parse(paymentData);
          const expiresAt = new Date(payment.expiresAt);
          const now = new Date();
          const diffTime = expiresAt.getTime() - now.getTime();
          const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
          
          setDaysRemaining(diffDays > 0 ? diffDays : 0);
        } catch (error) {
          console.error('Erro ao verificar pagamento:', error);
          setDaysRemaining(0);
        }
      } else {
        setDaysRemaining(0);
      }
    };
    
    checkPaymentStatus();
    // Verificar a cada minuto
    const interval = setInterval(checkPaymentStatus, 60000);
    
    // Listener para detectar mudanças no localStorage (quando o usuário retorna do pagamento)
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key && e.key.startsWith('payment_')) {
        checkPaymentStatus();
      }
    };
    
    // Listener para detectar quando a janela ganha foco (usuário retorna da aba de pagamento)
    const handleFocus = () => {
      checkPaymentStatus();
    };
    
    window.addEventListener('storage', handleStorageChange);
    window.addEventListener('focus', handleFocus);
    
    return () => {
      clearInterval(interval);
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('focus', handleFocus);
    };
  }, [user]);

  const handlePayment = async () => {
    console.log('🔵 Iniciando processo de pagamento');
      setLoading(true);
      setPaymentStatus('processing');
      
      try {
        const userId = user?.id || 'demo_user_' + Date.now();
        console.log('👤 Usando userId:', userId);
        console.log('💰 Criando sessão Asaas para R$', amount / 100);
      
      // Criar sessão de checkout do Asaas (redireciona para asaas.com)
        const result = await createCheckoutSession(userId, amount);
        console.log('✅ Sessão criada, redirecionando para Asaas...');
        
        // O createCheckoutSession deve redirecionar automaticamente
        // Se chegou até aqui, algo deu errado
        setPaymentStatus('error');
        onError?.('Erro ao redirecionar para o Asaas');
      
    } catch (error) {
      console.error('❌ Erro no pagamento:', error);
      setPaymentStatus('error');
      onError?.(error instanceof Error ? error.message : 'Erro ao processar pagamento');
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = () => {
    if (daysRemaining === null) return 'from-gray-500 to-gray-600';
    if (daysRemaining === 0) return 'from-red-500 to-red-600';
    if (daysRemaining <= 7) return 'from-yellow-500 to-orange-600';
    return 'from-green-500 to-emerald-600';
  };

  const getStatusText = () => {
    if (daysRemaining === null) return 'Verificando...';
    if (daysRemaining === 0) return 'Vencido';
    if (daysRemaining === 1) return '1 dia restante';
    return `${daysRemaining} dias restantes`;
  };

  return (
    <>
      {/* Botão flutuante */}
      <Button
        onClick={() => setShowModal(true)}
        className={`fixed bottom-6 right-6 w-16 h-16 rounded-full bg-gradient-to-r ${getStatusColor()} hover:scale-110 shadow-lg hover:shadow-xl transform transition-all duration-300 z-50 ${className}`}
        title={`Pagar Mensalidade - R$ ${(amount / 100).toFixed(2)} - ${getStatusText()}`}
      >
        <CreditCard className="h-6 w-6 text-white" />
      </Button>

      {/* Informações flutuantes */}
      <div className="fixed bottom-24 right-6 bg-white/95 backdrop-blur-sm border border-gray-200 rounded-lg p-3 shadow-lg max-w-xs z-40">
        <div className="text-sm">
          <div className="font-semibold text-gray-900 mb-1">Status do Pagamento</div>
          <div className="flex items-center gap-2 mb-2">
            <Calendar className="h-4 w-4 text-gray-500" />
            <span className={`text-sm font-medium ${
              daysRemaining === 0 ? 'text-red-600' : 
              daysRemaining && daysRemaining <= 7 ? 'text-yellow-600' : 'text-green-600'
            }`}>
              {getStatusText()}
            </span>
          </div>
          <div className="text-gray-600 mb-2">R$ {(amount / 100).toFixed(2)}/mês</div>
          <div className="text-xs text-gray-500">
            Clique no botão para renovar
          </div>
        </div>
      </div>

      {/* Modal de pagamento */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[100] p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full p-6 relative">
            {/* Botão fechar */}
            <button
              onClick={() => setShowModal(false)}
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-600"
            >
              <X className="h-5 w-5" />
            </button>

            {/* Conteúdo do modal */}
            <div className="text-center">
              <div className="mb-4">
                <div className="mx-auto w-16 h-16 bg-gradient-to-r from-green-500 to-emerald-600 rounded-full flex items-center justify-center mb-4">
                  {paymentStatus === 'processing' ? (
                    <Loader2 className="h-8 w-8 text-white animate-spin" />
                  ) : paymentStatus === 'success' ? (
                    <CheckCircle className="h-8 w-8 text-white" />
                  ) : paymentStatus === 'error' ? (
                    <AlertTriangle className="h-8 w-8 text-white" />
                  ) : (
                    <CreditCard className="h-8 w-8 text-white" />
                  )}
                </div>
                
                <h3 className="text-xl font-semibold text-gray-900 mb-2">
                  {paymentStatus === 'processing' ? 'Processando Pagamento...' :
                   paymentStatus === 'success' ? 'Pagamento Realizado!' :
                   paymentStatus === 'error' ? 'Erro no Pagamento' :
                   'Renovar Mensalidade'}
                </h3>
                
                {paymentStatus === 'idle' && (
                  <>
                    <p className="text-gray-600 mb-4">
                       Você será redirecionado para o Asaas para completar o pagamento
                     </p>
                    <div className="bg-gray-50 rounded-lg p-4 mb-6">
                      <div className="flex justify-between items-center mb-2">
                        <span className="text-gray-600">Valor:</span>
                        <span className="font-semibold text-lg">R$ {(amount / 100).toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between items-center mb-2">
                        <span className="text-gray-600">Período:</span>
                        <span className="font-medium">30 dias</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-gray-600">Status atual:</span>
                        <span className={`font-medium ${
                          daysRemaining === 0 ? 'text-red-600' : 
                          daysRemaining && daysRemaining <= 7 ? 'text-yellow-600' : 'text-green-600'
                        }`}>
                          {getStatusText()}
                        </span>
                      </div>
                    </div>
                  </>
                )}
                
                {paymentStatus === 'processing' && (
                   <p className="text-gray-600 mb-4">
                     Redirecionando para o Asaas...
                   </p>
                 )}
                
                {paymentStatus === 'success' && (
                  <p className="text-green-600 mb-4">
                    Seu acesso foi renovado por mais 30 dias!
                  </p>
                )}
                
                {paymentStatus === 'error' && (
                  <p className="text-red-600 mb-4">
                    Ocorreu um erro ao processar o pagamento. Tente novamente.
                  </p>
                )}
              </div>

              {/* Botões */}
              {paymentStatus === 'idle' && (
                <div className="flex gap-3">
                  <Button
                    onClick={() => setShowModal(false)}
                    variant="outline"
                    className="flex-1"
                  >
                    Cancelar
                  </Button>
                  <Button
                    onClick={handlePayment}
                    disabled={loading}
                    className="flex-1 bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700"
                  >
                    {loading ? (
                      <Loader2 className="h-4 w-4 animate-spin mr-2" />
                    ) : (
                      <CreditCard className="h-4 w-4 mr-2" />
                    )}
                    Pagar Agora
                  </Button>
                </div>
              )}
              
              {paymentStatus === 'error' && (
                <div className="flex gap-3">
                  <Button
                    onClick={() => setShowModal(false)}
                    variant="outline"
                    className="flex-1"
                  >
                    Fechar
                  </Button>
                  <Button
                    onClick={() => setPaymentStatus('idle')}
                    className="flex-1 bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700"
                  >
                    Tentar Novamente
                  </Button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}

// Componente de informações sobre o pagamento (mantido para compatibilidade)
export function PaymentInfo() {
  return null; // Agora as informações estão integradas no componente principal
}