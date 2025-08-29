import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { CheckCircle, CreditCard, Smartphone, FileText, ArrowLeft, Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

export default function PaymentCheckout() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [processing, setProcessing] = useState(false);
  const [selectedMethod, setSelectedMethod] = useState<'pix' | 'boleto' | 'card'>('pix');

  const sessionId = searchParams.get('session_id');
  const userId = searchParams.get('user_id');
  const amount = parseInt(searchParams.get('amount') || '5000');
  const provider = searchParams.get('provider');

  useEffect(() => {
    if (!sessionId || !userId || provider !== 'asaas') {
      toast({
        title: 'Erro',
        description: 'Parâmetros de pagamento inválidos',
        variant: 'destructive',
      });
      navigate('/admin');
    }
  }, [sessionId, userId, provider, navigate, toast]);

  const handlePayment = async () => {
    setProcessing(true);
    
    try {
      // Simular processamento do pagamento
      await new Promise(resolve => setTimeout(resolve, 3000));
      
      // Simular sucesso do pagamento
      const success = Math.random() > 0.1; // 90% de chance de sucesso
      
      if (success) {
        toast({
          title: 'Pagamento Aprovado!',
          description: 'Seu pagamento foi processado com sucesso.',
        });
        
        // Redirecionar para página de sucesso
        navigate(`/payment-success?session_id=${sessionId}&provider=asaas`);
      } else {
        toast({
          title: 'Pagamento Recusado',
          description: 'Houve um problema ao processar seu pagamento. Tente novamente.',
          variant: 'destructive',
        });
        
        // Redirecionar para página de cancelamento
        navigate('/payment-cancel');
      }
    } catch (error) {
      console.error('Erro no pagamento:', error);
      toast({
        title: 'Erro no Pagamento',
        description: 'Ocorreu um erro inesperado. Tente novamente.',
        variant: 'destructive',
      });
      navigate('/payment-cancel');
    } finally {
      setProcessing(false);
    }
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(value / 100);
  };

  const paymentMethods = [
    {
      id: 'pix' as const,
      name: 'PIX',
      description: 'Pagamento instantâneo',
      icon: Smartphone,
      badge: 'Recomendado',
      badgeVariant: 'default' as const,
    },
    {
      id: 'boleto' as const,
      name: 'Boleto Bancário',
      description: 'Vencimento em 3 dias úteis',
      icon: FileText,
      badge: null,
      badgeVariant: null,
    },
    {
      id: 'card' as const,
      name: 'Cartão de Crédito',
      description: 'Aprovação imediata',
      icon: CreditCard,
      badge: null,
      badgeVariant: null,
    },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
      <div className="w-full max-w-2xl">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="flex items-center justify-center mb-4">
            <div className="bg-blue-600 rounded-full p-3">
              <CreditCard className="h-8 w-8 text-white" />
            </div>
          </div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            Checkout Asaas
          </h1>
          <p className="text-gray-600">
            Complete seu pagamento de forma segura
          </p>
        </div>

        <Card className="shadow-xl">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CheckCircle className="h-5 w-5 text-green-600" />
              Resumo do Pedido
            </CardTitle>
            <CardDescription>
              Mensalidade do sistema - 30 dias de acesso
            </CardDescription>
          </CardHeader>
          
          <CardContent className="space-y-6">
            {/* Resumo do valor */}
            <div className="bg-gray-50 rounded-lg p-4">
              <div className="flex justify-between items-center mb-2">
                <span className="text-gray-600">Mensalidade</span>
                <span className="font-medium">{formatCurrency(amount)}</span>
              </div>
              <div className="flex justify-between items-center mb-2">
                <span className="text-gray-600">Taxa de processamento</span>
                <span className="font-medium text-green-600">Grátis</span>
              </div>
              <Separator className="my-2" />
              <div className="flex justify-between items-center">
                <span className="text-lg font-semibold">Total</span>
                <span className="text-lg font-bold text-blue-600">
                  {formatCurrency(amount)}
                </span>
              </div>
            </div>

            {/* Métodos de pagamento */}
            <div>
              <h3 className="text-lg font-semibold mb-4">Escolha a forma de pagamento</h3>
              <div className="space-y-3">
                {paymentMethods.map((method) => {
                  const Icon = method.icon;
                  return (
                    <div
                      key={method.id}
                      className={`border rounded-lg p-4 cursor-pointer transition-all ${
                        selectedMethod === method.id
                          ? 'border-blue-500 bg-blue-50'
                          : 'border-gray-200 hover:border-gray-300'
                      }`}
                      onClick={() => setSelectedMethod(method.id)}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <Icon className="h-6 w-6 text-gray-600" />
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-medium">{method.name}</span>
                              {method.badge && (
                                <Badge variant={method.badgeVariant}>
                                  {method.badge}
                                </Badge>
                              )}
                            </div>
                            <p className="text-sm text-gray-600">
                              {method.description}
                            </p>
                          </div>
                        </div>
                        <div
                          className={`w-4 h-4 rounded-full border-2 ${
                            selectedMethod === method.id
                              ? 'border-blue-500 bg-blue-500'
                              : 'border-gray-300'
                          }`}
                        >
                          {selectedMethod === method.id && (
                            <div className="w-full h-full rounded-full bg-white scale-50" />
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Informações de segurança */}
            <div className="bg-green-50 border border-green-200 rounded-lg p-4">
              <div className="flex items-center gap-2 mb-2">
                <CheckCircle className="h-5 w-5 text-green-600" />
                <span className="font-medium text-green-800">Pagamento Seguro</span>
              </div>
              <p className="text-sm text-green-700">
                Seus dados estão protegidos com criptografia SSL de 256 bits.
                Processado pelo Asaas, certificado PCI DSS.
              </p>
            </div>

            {/* Botões de ação */}
            <div className="flex gap-3 pt-4">
              <Button
                variant="outline"
                onClick={() => navigate('/admin')}
                className="flex-1"
                disabled={processing}
              >
                <ArrowLeft className="h-4 w-4 mr-2" />
                Voltar
              </Button>
              
              <Button
                onClick={handlePayment}
                disabled={processing}
                className="flex-1 bg-blue-600 hover:bg-blue-700"
              >
                {processing ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Processando...
                  </>
                ) : (
                  <>
                    <CheckCircle className="h-4 w-4 mr-2" />
                    Finalizar Pagamento
                  </>
                )}
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Footer */}
        <div className="text-center mt-6 text-sm text-gray-500">
          <p>Ao continuar, você concorda com nossos termos de serviço.</p>
          <p className="mt-1">
            Dúvidas? Entre em contato conosco pelo suporte.
          </p>
        </div>
      </div>
    </div>
  );
}