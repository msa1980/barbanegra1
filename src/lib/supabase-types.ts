// Tipos TypeScript para a tabela de pagamentos
export interface Payment {
  id: string;
  user_id: string;
  stripe_session_id?: string;
  stripe_payment_intent_id?: string;
  amount: number; // valor em centavos
  currency: string;
  status: 'pending' | 'paid' | 'failed' | 'expired';
  payment_date?: string;
  expires_at: string;
  created_at: string;
  updated_at: string;
}

export interface PaymentStatus {
  isValid: boolean;
  expiresAt?: string;
  lastPayment?: Payment;
}

// Função para verificar se o pagamento está válido
export async function checkPaymentStatus(userId: string): Promise<PaymentStatus> {
  const { supabase } = await import('./supabase');
  
  const { data: payments, error } = await supabase
    .from('payments')
    .select('*')
    .eq('user_id', userId)
    .eq('status', 'paid')
    .order('payment_date', { ascending: false })
    .limit(1);

  if (error || !payments || payments.length === 0) {
    return { isValid: false };
  }

  const lastPayment = payments[0];
  const expiresAt = new Date(lastPayment.expires_at);
  const now = new Date();
  
  return {
    isValid: expiresAt > now,
    expiresAt: lastPayment.expires_at,
    lastPayment
  };
}

// Função para criar um novo período de pagamento
export async function createPaymentPeriod(userId: string, months: number = 1): Promise<string> {
  const { supabase } = await import('./supabase');
  
  const expiryDate = new Date();
  expiryDate.setMonth(expiryDate.getMonth() + months);
  
  const { data, error } = await supabase
    .from('payments')
    .insert({
      user_id: userId,
      amount: 5000, // R$ 50,00 em centavos
      expires_at: expiryDate.toISOString(),
      status: 'pending'
    })
    .select('id')
    .single();

  if (error) {
    throw new Error(`Erro ao criar período de pagamento: ${error.message}`);
  }

  return data.id;
}

// Função para atualizar status do pagamento
export async function updatePaymentStatus(
  paymentId: string, 
  status: Payment['status'],
  stripeData?: {
    sessionId?: string;
    paymentIntentId?: string;
  }
): Promise<void> {
  const { supabase } = await import('./supabase');
  
  const updateData: Partial<Payment> = {
    status,
    updated_at: new Date().toISOString()
  };

  if (status === 'paid') {
    updateData.payment_date = new Date().toISOString();
  }

  if (stripeData?.sessionId) {
    updateData.stripe_session_id = stripeData.sessionId;
  }

  if (stripeData?.paymentIntentId) {
    updateData.stripe_payment_intent_id = stripeData.paymentIntentId;
  }

  const { error } = await supabase
    .from('payments')
    .update(updateData)
    .eq('id', paymentId);

  if (error) {
    throw new Error(`Erro ao atualizar pagamento: ${error.message}`);
  }
}