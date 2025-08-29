// Implementação real do Stripe para frontend
import { loadStripe } from '@stripe/stripe-js';
import { supabase } from '../integrations/supabase/client';

// Chave pública do Stripe (substitua pela sua chave real)
const STRIPE_PUBLISHABLE_KEY = 'pk_test_51S1GUwF4D39Uc64zTDsrfYOG6nBOIG4F3w9cDSSaSJchWXmSbYQPgfvWQPIViZ0FI7cn23A3BuXyiVk0Of5M7xQI00F1NqfSLA';

// Inicializar Stripe
const stripePromise = loadStripe(STRIPE_PUBLISHABLE_KEY);

// Função para criar sessão de checkout (com fallback para simulação)
export const createCheckoutSession = async (userId: string, amount: number = 5000) => {
  try {
    console.log('🔵 Tentando criar sessão do Stripe para usuário:', userId);
    console.log('💰 Valor:', amount / 100, 'BRL');
    
    // NOTA: Para usar Stripe real, você precisa de um backend
    // Por enquanto, vamos usar simulação com redirecionamento para demonstrar o fluxo
    console.log('⚠️ Usando simulação com redirecionamento (para demonstração)');
    
    return await createCheckoutSessionFallback(userId, amount);
    
  } catch (error) {
    console.error('❌ Erro ao criar sessão do Stripe:', error);
    
    // Fallback: usar simulação local se Stripe falhar
    console.log('🔄 Usando fallback de simulação local...');
    return await createCheckoutSessionFallback(userId, amount);
  }
};

// Para implementar Stripe real, você precisará:
// 1. Criar um endpoint no backend (ex: /api/create-checkout-session)
// 2. No backend, usar a chave secreta do Stripe (sk_test_...)
// 3. Retornar o session_id para o frontend
// 4. Usar stripe.redirectToCheckout({ sessionId }) no frontend

// Exemplo de como seria com backend real:
// const createRealStripeSession = async (userId: string, amount: number) => {
//   const response = await fetch('/api/create-checkout-session', {
//     method: 'POST',
//     headers: { 'Content-Type': 'application/json' },
//     body: JSON.stringify({ userId, amount })
//   });
//   const { sessionId } = await response.json();
//   const stripe = await stripePromise;
//   return await stripe.redirectToCheckout({ sessionId });
// };

// Simulação de pagamento (para demonstração)
const createCheckoutSessionFallback = async (userId: string, amount: number) => {
  console.log('⚠️ SIMULAÇÃO: Redirecionando para página de pagamento simulada');
  console.log('💡 Para pagamento real, implemente um backend com Stripe');
  
  // Simular delay de processamento
  await new Promise(resolve => setTimeout(resolve, 1500));
  
  // Simular dados do pagamento
  const paymentId = `sim_${Date.now()}_${userId.slice(0, 8)}`;
  
  // Redirecionar para uma página de checkout simulada
  // Isso simula o comportamento do Stripe de redirecionar o usuário
  const checkoutUrl = `/payment-checkout?session_id=${paymentId}&user_id=${userId}&amount=${amount}`;
  
  console.log('🔗 Redirecionando para:', checkoutUrl);
  window.location.href = checkoutUrl;
  
  return { success: true, paymentId, isSimulated: true };
};

// Função para verificar status do pagamento
export const checkPaymentStatus = async (userId: string) => {
  try {
    // Primeiro, tentar verificar no localStorage
    const localPaymentData = localStorage.getItem(`payment_${userId}`);
    
    if (localPaymentData) {
      const payment = JSON.parse(localPaymentData);
      const now = new Date();
      const expiresAt = new Date(payment.expiresAt);
      
      const isValid = payment.status === 'completed' && expiresAt > now;
      
      return {
        hasValidPayment: isValid,
        latestPayment: isValid ? payment : null
      };
    }

    // Se não encontrar localmente, verificar no Supabase (se disponível)
    try {
      const { data: payments, error } = await supabase
        .from('payments')
        .select('*')
        .eq('user_id', userId)
        .eq('status', 'completed')
        .order('created_at', { ascending: false })
        .limit(1);

      if (error) {
        console.log('Tabela payments não encontrada, usando apenas localStorage');
        return { hasValidPayment: false, latestPayment: null };
      }

      if (payments && payments.length > 0) {
        const payment = payments[0];
        const now = new Date();
        const expiresAt = new Date(payment.expires_at);
        
        const isValid = expiresAt > now;
        
        return {
          hasValidPayment: isValid,
          latestPayment: isValid ? payment : null
        };
      }
    } catch (supabaseError) {
      console.log('Erro ao verificar Supabase, usando apenas localStorage:', supabaseError);
    }
    
    return { hasValidPayment: false, latestPayment: null };
  } catch (error) {
    console.error('Erro ao verificar status do pagamento:', error);
    return { hasValidPayment: false, latestPayment: null };
  }
};

// Função para marcar pagamento como concluído
export const markPaymentAsCompleted = async (paymentId: string, userId: string) => {
  try {
    const paymentData = {
      id: paymentId,
      userId: userId,
      amount: 5000,
      status: 'completed',
      paymentDate: new Date().toISOString(),
      expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString()
    };
    
    // Salvar no localStorage
    localStorage.setItem(`payment_${userId}`, JSON.stringify(paymentData));
    
    // Tentar salvar no Supabase também (se disponível)
    try {
      await supabase
        .from('payments')
        .insert({
          id: paymentId,
          user_id: userId,
          amount: 5000,
          status: 'completed',
          expires_at: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString()
        });
    } catch (supabaseError) {
      console.log('Erro ao salvar no Supabase, usando apenas localStorage:', supabaseError);
    }
    
    return { success: true };
  } catch (error) {
    console.error('Erro ao marcar pagamento como concluído:', error);
    throw error;
  }
};

// Função para processar webhook do Stripe (para uso futuro no backend)
export const handleStripeWebhook = async (event: any) => {
  console.log('Webhook do Stripe recebido:', event.type);
  
  switch (event.type) {
    case 'checkout.session.completed':
      const session = event.data.object;
      const userId = session.client_reference_id || session.metadata?.user_id;
      
      if (userId) {
        await markPaymentAsCompleted(session.id, userId);
        console.log('Pagamento confirmado via webhook para usuário:', userId);
      }
      break;
      
    default:
      console.log('Tipo de evento não tratado:', event.type);
  }
};