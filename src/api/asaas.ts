// Implementação da API do Asaas para pagamentos
import { supabase } from '../integrations/supabase/client';

// Configurações do Asaas
const ASAAS_BASE_URL = 'https://www.asaas.com/api/v3';
const ASAAS_SANDBOX_URL = 'https://sandbox.asaas.com/api/v3';

// Use a chave de API do ambiente sandbox para testes
// Para produção, substitua pela chave real
const ASAAS_API_KEY = process.env.REACT_APP_ASAAS_API_KEY || '$aact_prod_000MzkwODA2MWY2OGM3MWRlMDU2NWM3MzJlNzZmNGZhZGY6Ojk5MTEzMjY1LWFkM2MtNDVkZS1hMjU1LWYzMGJkOTk3YjMzNjo6JGFhY2hfYmJjMTFjMzUtOGNkNS00NGVlLWE5NzAtZGY2ZmM3NDk1ZTBm';
const IS_SANDBOX = process.env.NODE_ENV !== 'production';

const API_BASE_URL = IS_SANDBOX ? ASAAS_SANDBOX_URL : ASAAS_BASE_URL;

// Tipos para a API do Asaas
interface AsaasCustomer {
  id?: string;
  name: string;
  email: string;
  cpfCnpj?: string;
  phone?: string;
}

interface AsaasPayment {
  id?: string;
  customer: string;
  billingType: 'BOLETO' | 'CREDIT_CARD' | 'PIX' | 'UNDEFINED';
  dueDate: string;
  value: number;
  description?: string;
  externalReference?: string;
  installmentCount?: number;
  installmentValue?: number;
  discount?: {
    value: number;
    dueDateLimitDays: number;
    type: 'FIXED' | 'PERCENTAGE';
  };
  fine?: {
    value: number;
    type: 'FIXED' | 'PERCENTAGE';
  };
  interest?: {
    value: number;
    type: 'PERCENTAGE';
  };
  postalService?: boolean;
}

interface AsaasPaymentResponse {
  object: string;
  id: string;
  dateCreated: string;
  customer: string;
  paymentLink?: string;
  dueDate: string;
  value: number;
  netValue: number;
  billingType: string;
  canBePaidAfterDueDate: boolean;
  pixTransaction?: any;
  status: 'PENDING' | 'RECEIVED' | 'CONFIRMED' | 'OVERDUE' | 'REFUNDED' | 'RECEIVED_IN_CASH' | 'REFUND_REQUESTED' | 'CHARGEBACK_REQUESTED' | 'CHARGEBACK_DISPUTE' | 'AWAITING_CHARGEBACK_REVERSAL' | 'DUNNING_REQUESTED' | 'DUNNING_RECEIVED' | 'AWAITING_RISK_ANALYSIS';
  description?: string;
  externalReference?: string;
  originalValue?: number;
  interestValue?: number;
  originalDueDate?: string;
  paymentDate?: string;
  clientPaymentDate?: string;
  installmentNumber?: number;
  invoiceUrl?: string;
  bankSlipUrl?: string;
  transactionReceiptUrl?: string;
}

// Função para fazer requisições à API do Asaas
const asaasRequest = async (endpoint: string, options: RequestInit = {}) => {
  const url = `${API_BASE_URL}${endpoint}`;
  
  const defaultHeaders = {
    'Content-Type': 'application/json',
    'access_token': ASAAS_API_KEY,
  };

  const config: RequestInit = {
    ...options,
    headers: {
      ...defaultHeaders,
      ...options.headers,
    },
  };

  console.log(`🔵 Fazendo requisição para Asaas: ${url}`);
  
  try {
    const response = await fetch(url, config);
    
    if (!response.ok) {
      const errorData = await response.text();
      console.error('❌ Erro na API do Asaas:', response.status, errorData);
      throw new Error(`Erro na API do Asaas: ${response.status} - ${errorData}`);
    }

    const data = await response.json();
    console.log('✅ Resposta da API do Asaas:', data);
    return data;
  } catch (error) {
    // Verificar se é erro de CORS ou rede
    if (error instanceof TypeError && error.message.includes('Failed to fetch')) {
      console.warn('⚠️ Erro de CORS/Rede detectado. A API do Asaas não pode ser acessada diretamente do frontend.');
      console.warn('💡 Para usar a API real, implemente um backend proxy ou use o modo simulação.');
      throw new Error('CORS_ERROR');
    }
    throw error;
  }
};

// Função para criar ou buscar um cliente
export const createOrGetCustomer = async (userData: {
  id: string;
  name: string;
  email: string;
  phone?: string;
}): Promise<AsaasCustomer> => {
  try {
    // Primeiro, tentar buscar o cliente pelo email
    const existingCustomers = await asaasRequest(`/customers?email=${encodeURIComponent(userData.email)}`);
    
    if (existingCustomers.data && existingCustomers.data.length > 0) {
      console.log('👤 Cliente já existe no Asaas:', existingCustomers.data[0]);
      return existingCustomers.data[0];
    }

    // Se não existir, criar um novo cliente
    const customerData: AsaasCustomer = {
      name: userData.name,
      email: userData.email,
      phone: userData.phone,
    };

    const newCustomer = await asaasRequest('/customers', {
      method: 'POST',
      body: JSON.stringify(customerData),
    });

    console.log('👤 Novo cliente criado no Asaas:', newCustomer);
    return newCustomer;
  } catch (error) {
    console.error('❌ Erro ao criar/buscar cliente:', error);
    
    // Se for erro de CORS, usar simulação
    if (error instanceof Error && error.message === 'CORS_ERROR') {
      console.log('🔄 Usando cliente simulado devido ao erro de CORS');
      return {
        id: `sim_customer_${Date.now()}`,
        name: userData.name,
        email: userData.email,
        phone: userData.phone,
      };
    }
    
    throw error;
  }
};

// Função para criar uma cobrança
export const createPayment = async (
  userId: string,
  amount: number = 5000, // R$ 50,00 em centavos
  billingType: 'BOLETO' | 'CREDIT_CARD' | 'PIX' = 'PIX'
): Promise<AsaasPaymentResponse> => {
  try {
    console.log('🔵 Criando cobrança no Asaas para usuário:', userId);
    console.log('💰 Valor:', amount / 100, 'BRL');
    console.log('💳 Tipo:', billingType);

    // Primeiro, precisamos ter um cliente no Asaas
    // Para demonstração, vamos usar dados fictícios
    const customer = await createOrGetCustomer({
      id: userId,
      name: `Cliente ${userId.slice(0, 8)}`,
      email: `cliente-${userId.slice(0, 8)}@exemplo.com`,
      phone: '11999999999',
    });

    // Calcular data de vencimento (7 dias a partir de hoje)
    const dueDate = new Date();
    dueDate.setDate(dueDate.getDate() + 7);
    const dueDateString = dueDate.toISOString().split('T')[0]; // YYYY-MM-DD

    const paymentData: AsaasPayment = {
      customer: customer.id!,
      billingType,
      dueDate: dueDateString,
      value: amount / 100, // Asaas usa valores em reais, não centavos
      description: 'Mensalidade do sistema - 30 dias',
      externalReference: `payment_${userId}_${Date.now()}`,
    };

    // Se for PIX, não precisa de installments
    if (billingType === 'CREDIT_CARD') {
      paymentData.installmentCount = 1;
    }

    const payment = await asaasRequest('/payments', {
      method: 'POST',
      body: JSON.stringify(paymentData),
    });

    console.log('✅ Cobrança criada no Asaas:', payment);
    return payment;
  } catch (error) {
    console.error('❌ Erro ao criar cobrança:', error);
    
    // Se for erro de CORS, usar simulação
    if (error instanceof Error && error.message === 'CORS_ERROR') {
      console.log('🔄 Usando cobrança simulada devido ao erro de CORS');
      const simulatedPayment: AsaasPaymentResponse = {
        object: 'payment',
        id: `sim_payment_${Date.now()}_${userId.slice(0, 8)}`,
        dateCreated: new Date().toISOString(),
        customer: `sim_customer_${userId.slice(0, 8)}`,
        dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        value: amount / 100,
        netValue: amount / 100,
        billingType: billingType,
        canBePaidAfterDueDate: true,
        paymentLink: null, // Simulação não tem link real
        status: 'PENDING'
      };
      return simulatedPayment;
    }
    
    throw error;
  }
};

// Função para verificar status de um pagamento
export const getPaymentStatus = async (paymentId: string): Promise<AsaasPaymentResponse> => {
  try {
    const payment = await asaasRequest(`/payments/${paymentId}`);
    console.log('📊 Status do pagamento:', payment);
    return payment;
  } catch (error) {
    console.error('❌ Erro ao verificar status do pagamento:', error);
    throw error;
  }
};

// Função para criar sessão de checkout
export const createCheckoutSession = async (userId: string, amount: number = 5000) => {
  try {
    // Criar cobrança real no Asaas (ou simulada em caso de CORS)
    const payment = await createPayment(userId, amount, 'PIX');
    
    // Redirecionar para link de pagamento real ou página de checkout local
    if (payment.paymentLink) {
      console.log('🔗 Redirecionando para pagamento Asaas:', payment.paymentLink);
      window.location.href = payment.paymentLink;
    } else {
      // Se não houver link (simulação), usar página de checkout local
      const checkoutUrl = `/payment-checkout?session_id=${payment.id}&user_id=${userId}&amount=${amount}&provider=asaas`;
      console.log('🔗 Redirecionando para checkout local (simulação):', checkoutUrl);
      window.location.href = checkoutUrl;
    }
    
    return { success: true, paymentId: payment.id, provider: 'asaas' };
  } catch (error) {
    console.error('Erro ao criar cobrança:', error);
    throw error;
  }
};

// Função para verificar status do pagamento do usuário
export const checkPaymentStatus = async (userId: string) => {
  try {
    // Primeiro verificar no localStorage
    const localPayment = localStorage.getItem(`payment_${userId}`);
    if (localPayment) {
      const payment = JSON.parse(localPayment);
      const now = new Date();
      const expiresAt = new Date(payment.expiresAt);
      
      if (expiresAt > now) {
        return {
          hasValidPayment: true,
          latestPayment: payment
        };
      }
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
      expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
      provider: 'asaas'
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
          expires_at: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
          provider: 'asaas'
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



// Função para processar webhook do Asaas (para uso futuro no backend)
export const handleAsaasWebhook = async (event: any) => {
  console.log('Webhook do Asaas recebido:', event.event);
  
  switch (event.event) {
    case 'PAYMENT_RECEIVED':
    case 'PAYMENT_CONFIRMED':
      const payment = event.payment;
      const userId = payment.externalReference?.split('_')[1]; // Extrair userId da referência
      
      if (userId) {
        await markPaymentAsCompleted(payment.id, userId);
        console.log('Pagamento confirmado via webhook para usuário:', userId);
      }
      break;
      
    default:
      console.log('Tipo de evento não tratado:', event.event);
  }
};

// Função para obter link de pagamento PIX
export const getPixPaymentLink = async (paymentId: string): Promise<string | null> => {
  try {
    const payment = await getPaymentStatus(paymentId);
    
    if (payment.billingType === 'PIX' && payment.paymentLink) {
      return payment.paymentLink;
    }
    
    return null;
  } catch (error) {
    console.error('❌ Erro ao obter link PIX:', error);
    return null;
  }
};

// Função para obter URL do boleto
export const getBoletoUrl = async (paymentId: string): Promise<string | null> => {
  try {
    const payment = await getPaymentStatus(paymentId);
    
    if (payment.billingType === 'BOLETO' && payment.bankSlipUrl) {
      return payment.bankSlipUrl;
    }
    
    return null;
  } catch (error) {
    console.error('❌ Erro ao obter URL do boleto:', error);
    return null;
  }
};