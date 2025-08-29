import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { CreditCard, Loader2, CheckCircle, AlertCircle } from 'lucide-react';
import { createMonthlyFeeCheckoutSession } from '@/api/mercadopago';
import { createMonthlyFeePayment, markMonthlyFeePaymentAsCompleted } from '@/api/monthlyFeePayments';
import { useAuth } from '@/contexts/AuthContext';

interface LoginPaymentButtonProps {
  onPaymentSuccess?: () => void;
}

export default function LoginPaymentButton({ onPaymentSuccess }: LoginPaymentButtonProps) {
  const [loading, setLoading] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [customerData, setCustomerData] = useState({
    name: '',
    email: '',
    phone: ''
  });
  const { toast } = useToast();
  const { checkPaymentStatus } = useAuth();

  // Detectar retorno do pagamento através de polling
  useEffect(() => {
    let pollInterval: NodeJS.Timeout;
    
    // Verificar se há um pagamento em andamento no localStorage
    const paymentInProgress = localStorage.getItem('mercadopago_payment_in_progress');
    
    if (paymentInProgress) {
      // Fazer polling para verificar se o pagamento foi concluído
      pollInterval = setInterval(async () => {
        try {
          await checkPaymentStatus();
          
          // Se chegou até aqui, o pagamento foi aprovado
          localStorage.removeItem('mercadopago_payment_in_progress');
          
          toast({
            title: "Pagamento realizado com sucesso!",
            description: "Seu acesso foi liberado. Recarregando a página...",
            variant: "default",
          });
          
          // Chamar callback se fornecido
          if (onPaymentSuccess) {
            onPaymentSuccess();
          }
          
          // Recarregar a página após um breve delay
          setTimeout(() => {
            window.location.reload();
          }, 2000);
          
          clearInterval(pollInterval);
        } catch (error) {
          // Pagamento ainda não foi processado, continuar polling
          console.log('Aguardando confirmação do pagamento...');
        }
      }, 3000); // Verificar a cada 3 segundos
      
      // Parar o polling após 5 minutos
      setTimeout(() => {
        clearInterval(pollInterval);
        localStorage.removeItem('mercadopago_payment_in_progress');
      }, 300000);
    }
    
    return () => {
      if (pollInterval) {
        clearInterval(pollInterval);
      }
    };
  }, []);

  const handlePayment = async () => {
    if (!customerData.name || !customerData.email) {
      toast({
        title: "Dados incompletos",
        description: "Por favor, preencha nome e email.",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);
    
    try {
      const [firstName, ...lastNameParts] = customerData.name.split(' ');
      const lastName = lastNameParts.join(' ') || 'Cliente';
      
      // Registrar pagamento no banco de dados
      const payment = await createMonthlyFeePayment({
        customerName: customerData.name,
        customerEmail: customerData.email,
        customerPhone: customerData.phone,
        amount: 1.00
      });
      
      // Marcar pagamento como em andamento
      localStorage.setItem('mercadopago_payment_in_progress', 'true');
      
      // Criar sessão de checkout do Mercado Pago
      await createMonthlyFeeCheckoutSession(
        {
          email: customerData.email,
          firstName: firstName,
          lastName: lastName,
          phone: customerData.phone
        },
        1.00 // R$ 1,00
      );
      
      // O redirecionamento acontece automaticamente na função acima
    } catch (error: any) {
      console.error('Erro ao processar pagamento:', error);
      toast({
        title: "Erro no pagamento",
        description: error.message || "Ocorreu um erro ao processar o pagamento.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  if (!showForm) {
    return (
      <div className="mt-4">
        <Button
          onClick={() => setShowForm(true)}
          className="w-full bg-gradient-to-r from-green-600 to-emerald-700 hover:from-green-700 hover:to-emerald-800 text-white font-semibold py-3 rounded-xl shadow-lg hover:shadow-xl transform transition-all duration-300 hover:scale-105"
        >
          <CreditCard className="h-4 w-4 mr-2" />
          Pagar Mensalidade (R$ 1,00)
        </Button>
      </div>
    );
  }

  return (
    <Card className="mt-4 border-green-200 bg-green-50/50">
      <CardHeader className="pb-4">
        <CardTitle className="text-lg flex items-center gap-2 text-green-700">
          <CreditCard className="h-5 w-5" />
          Pagamento da Mensalidade
        </CardTitle>
        <CardDescription className="text-green-600">
          Pague R$ 1,00 para liberar o acesso ao sistema
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="customer-name" className="text-sm font-medium text-gray-700">
            Nome Completo *
          </Label>
          <Input
            id="customer-name"
            type="text"
            value={customerData.name}
            onChange={(e) => setCustomerData(prev => ({ ...prev, name: e.target.value }))}
            placeholder="Seu nome completo"
            className="border-green-200 focus:border-green-500 focus:ring-green-100"
            required
          />
        </div>
        
        <div className="space-y-2">
          <Label htmlFor="customer-email" className="text-sm font-medium text-gray-700">
            Email *
          </Label>
          <Input
            id="customer-email"
            type="email"
            value={customerData.email}
            onChange={(e) => setCustomerData(prev => ({ ...prev, email: e.target.value }))}
            placeholder="seu@email.com"
            className="border-green-200 focus:border-green-500 focus:ring-green-100"
            required
          />
        </div>
        
        <div className="space-y-2">
          <Label htmlFor="customer-phone" className="text-sm font-medium text-gray-700">
            Telefone (opcional)
          </Label>
          <Input
            id="customer-phone"
            type="tel"
            value={customerData.phone}
            onChange={(e) => setCustomerData(prev => ({ ...prev, phone: e.target.value }))}
            placeholder="(11) 99999-9999"
            className="border-green-200 focus:border-green-500 focus:ring-green-100"
          />
        </div>

        <div className="bg-green-100 border border-green-200 rounded-lg p-3 text-sm text-green-700">
          <div className="flex items-center gap-2 mb-1">
            <CheckCircle className="h-4 w-4" />
            <span className="font-medium">Pagamento Seguro</span>
          </div>
          <p>Processado pelo Mercado Pago com total segurança.</p>
        </div>

        <div className="flex gap-2">
          <Button
            variant="outline"
            onClick={() => setShowForm(false)}
            className="flex-1 border-gray-300 text-gray-600 hover:bg-gray-50"
            disabled={loading}
          >
            Cancelar
          </Button>
          <Button
            onClick={handlePayment}
            disabled={loading || !customerData.name || !customerData.email}
            className="flex-1 bg-gradient-to-r from-green-600 to-emerald-700 hover:from-green-700 hover:to-emerald-800 text-white"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Processando...
              </>
            ) : (
              <>
                <CreditCard className="h-4 w-4 mr-2" />
                Pagar R$ 1,00
              </>
            )}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}