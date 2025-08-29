import React, { useState } from 'react';
import { loadStripe } from '@stripe/stripe-js';
import { Button } from '@/components/ui/button';
import { CreditCard, Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

// Chave pública do Stripe
const stripePromise = loadStripe('pk_test_51S1GUwF4D39Uc64zTDsrfYOG6nBOIG4F3w9cDSSaSJchWXmSbYQPgfvWQPIViZ0FI7cn23A3BuXyiVk0Of5M7xQI00F1NqfSLA');

interface StripePaymentButtonProps {
  className?: string;
}

export default function StripePaymentButton({ className = '' }: StripePaymentButtonProps) {
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  const handlePayment = async () => {
    setLoading(true);
    
    try {
      const stripe = await stripePromise;
      
      if (!stripe) {
        throw new Error('Stripe não foi carregado corretamente');
      }

      // Criar sessão de checkout no backend (simulado)
      const response = await fetch('/api/create-checkout-session', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          amount: 5000, // R$ 50,00 em centavos
          currency: 'brl',
          description: 'Mensalidade do Sistema de Gestão - Salão de Beleza',
        }),
      });

      if (!response.ok) {
        // Para demonstração, vamos simular um checkout direto
        // Em produção, você precisaria de um backend para criar a sessão
        toast({
          title: "Funcionalidade em Desenvolvimento",
          description: "O pagamento via Stripe será implementado com backend completo. Por enquanto, esta é uma demonstração da interface.",
          variant: "default",
        });
        return;
      }

      const session = await response.json();

      // Redirecionar para o Stripe Checkout
      const result = await stripe.redirectToCheckout({
        sessionId: session.id,
      });

      if (result.error) {
        toast({
          title: "Erro no Pagamento",
          description: result.error.message,
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error('Erro no pagamento:', error);
      toast({
        title: "Demonstração do Stripe",
        description: "Botão de pagamento configurado com suas chaves Stripe. Para funcionar completamente, é necessário implementar o backend para criar sessões de checkout.",
        variant: "default",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Button
      onClick={handlePayment}
      disabled={loading}
      className={`fixed bottom-6 right-6 w-16 h-16 rounded-full bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 shadow-lg hover:shadow-xl transform transition-all duration-300 hover:scale-110 z-50 ${className}`}
      title="Pagar Mensalidade - R$ 50,00"
    >
      {loading ? (
        <Loader2 className="h-6 w-6 animate-spin text-white" />
      ) : (
        <CreditCard className="h-6 w-6 text-white" />
      )}
    </Button>
  );
}

// Componente de informações sobre o pagamento
export function PaymentInfo() {
  return (
    <div className="fixed bottom-24 right-6 bg-white/95 backdrop-blur-sm border border-gray-200 rounded-lg p-3 shadow-lg max-w-xs z-40">
      <div className="text-sm">
        <div className="font-semibold text-gray-900 mb-1">Mensalidade do Sistema</div>
        <div className="text-gray-600 mb-2">R$ 50,00/mês</div>
        <div className="text-xs text-gray-500">
          Pagamento seguro via Stripe
        </div>
      </div>
    </div>
  );
}