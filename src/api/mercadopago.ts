// API do Mercado Pago para processamento de pagamentos de mensalidade

// Configuração da API do Mercado Pago
const MERCADOPAGO_ACCESS_TOKEN = import.meta.env.VITE_MERCADOPAGO_ACCESS_TOKEN || process.env.REACT_APP_MERCADOPAGO_ACCESS_TOKEN;
const API_BASE_URL = 'https://api.mercadopago.com';

// Interfaces para tipos do Mercado Pago
export interface MercadoPagoCustomer {
  id?: string;
  email: string;
  first_name: string;
  last_name: string;
  phone?: {
    area_code: string;
    number: string;
  };
  identification?: {
    type: string;
    number: string;
  };
  address?: {
    street_name: string;
    street_number: number;
    zip_code: string;
  };
}

export interface MercadoPagoPayment {
  id?: string;
  transaction_amount: number;
  description: string;
  payment_method_id?: string;
  payer: {
    email: string;
    first_name?: string;
    last_name?: string;
  };
  external_reference?: string;
  notification_url?: string;
  back_urls?: {
    success: string;
    failure: string;
    pending: string;
  };
}

export interface MercadoPagoPreference {
  id?: string;
  items: Array<{
    id: string;
    title: string;
    description: string;
    quantity: number;
    currency_id: string;
    unit_price: number;
    category_id?: string;
  }>;
  payer?: {
    name?: string;
    surname?: string;
    email?: string;
    phone?: {
      area_code?: string;
      number?: string;
    };
  };
  back_urls?: {
    success: string;
    failure: string;
    pending: string;
  };
  auto_return?: 'approved' | 'all';
  external_reference?: string;
  notification_url?: string;
  init_point?: string;
  sandbox_init_point?: string;
  payment_methods?: {
    excluded_payment_methods?: Array<{
      id: string;
    }>;
    excluded_payment_types?: Array<{
      id: string;
    }>;
    installments?: number;
  };
  statement_descriptor?: string;
  expires?: boolean;
}

export interface MercadoPagoPaymentResponse {
  id: string;
  status: 'pending' | 'approved' | 'authorized' | 'in_process' | 'in_mediation' | 'rejected' | 'cancelled' | 'refunded' | 'charged_back';
  status_detail: string;
  date_created: string;
  date_approved?: string;
  money_release_date?: string;
  operation_type: string;
  issuer_id: string;
  payment_method_id: string;
  payment_type_id: string;
  currency_id: string;
  transaction_amount: number;
  net_received_amount: number;
  total_paid_amount: number;
  fee_details: Array<{
    type: string;
    amount: number;
    fee_payer: string;
  }>;
  differential_pricing_id?: string;
  financing_group?: string;
  deduction_schema?: string;
  payer: {
    type: string;
    id: string;
    email: string;
    identification: {
      type: string;
      number: string;
    };
    first_name: string;
    last_name: string;
  };
  metadata: Record<string, any>;
  additional_info: {
    available_balance?: number;
    nsu_processadora?: string;
    authentication_code?: string;
  };
  order: Record<string, any>;
  external_reference?: string;
  transaction_details: {
    payment_method_reference_id?: string;
    net_received_amount: number;
    total_paid_amount: number;
    overpaid_amount: number;
    external_resource_url?: string;
    installment_amount?: number;
    financial_institution?: string;
    payable_deferral_period?: string;
    acquirer_reference?: string;
  };
  card?: Record<string, any>;
  statement_descriptor?: string;
  installments: number;
  pos_id?: string;
  store_id?: string;
  collector_id: number;
  money_release_schema?: string;
  taxes_amount: number;
  counter_currency?: string;
  shipping_amount: number;
  pos_data_input_mode?: string;
  tags?: string[];
}

// Função para fazer requisições à API do Mercado Pago
export async function mercadoPagoRequest(endpoint: string, options: RequestInit = {}): Promise<any> {
  const url = `${API_BASE_URL}${endpoint}`;
  
  const defaultHeaders = {
    'Authorization': `Bearer ${MERCADOPAGO_ACCESS_TOKEN}`,
    'Content-Type': 'application/json',
    'X-Idempotency-Key': `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
  };

  try {
    const response = await fetch(url, {
      ...options,
      headers: {
        ...defaultHeaders,
        ...options.headers,
      },
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(`Erro na API do Mercado Pago: ${response.status} - ${errorData.message || response.statusText}`);
    }

    return await response.json();
  } catch (error: any) {
    // Detectar erro de CORS ou rede
    if (error.name === 'TypeError' && error.message.includes('Failed to fetch')) {
      throw new Error('CORS_ERROR');
    }
    throw error;
  }
}

// Criar ou buscar cliente no Mercado Pago
export async function createOrGetMercadoPagoCustomer(customerData: {
  email: string;
  firstName: string;
  lastName: string;
  phone?: string;
}): Promise<MercadoPagoCustomer> {
  try {
    // Primeiro, tentar buscar cliente existente por email
    const searchResponse = await mercadoPagoRequest(`/v1/customers/search?email=${encodeURIComponent(customerData.email)}`);
    
    if (searchResponse.results && searchResponse.results.length > 0) {
      return searchResponse.results[0];
    }

    // Se não encontrar, criar novo cliente
    const newCustomer: Partial<MercadoPagoCustomer> = {
      email: customerData.email,
      first_name: customerData.firstName,
      last_name: customerData.lastName,
    };

    if (customerData.phone) {
      const phoneMatch = customerData.phone.match(/\((\d{2})\)\s*(\d+)/);
      if (phoneMatch) {
        newCustomer.phone = {
          area_code: phoneMatch[1],
          number: phoneMatch[2].replace(/\D/g, '')
        };
      }
    }

    const response = await mercadoPagoRequest('/v1/customers', {
      method: 'POST',
      body: JSON.stringify(newCustomer),
    });

    return response;
  } catch (error: any) {
    if (error.message === 'CORS_ERROR') {
      console.warn('⚠️ Erro de CORS ao acessar API do Mercado Pago. Usando dados simulados.');
      // Retornar cliente simulado
      return {
        id: `sim_customer_${Date.now()}`,
        email: customerData.email,
        first_name: customerData.firstName,
        last_name: customerData.lastName,
        phone: customerData.phone ? {
          area_code: '11',
          number: customerData.phone.replace(/\D/g, '')
        } : undefined
      };
    }
    throw error;
  }
}

// Detectar ambiente e configurar URLs apropriadas
function getEnvironmentUrls() {
  const isDevelopment = import.meta.env.DEV || window.location.hostname === 'localhost';
  
  // URL base configurada para produção
  const baseUrl = isDevelopment 
    ? `http://localhost:${window.location.port || '5173'}`
    : import.meta.env.VITE_SITE_URL || 'https://barbanegra.saloes.online';
  
  return {
    success: `${baseUrl}/admin-login?payment_status=success&source=mercadopago&auto_redirect=true`,
    failure: `${baseUrl}/admin-login?payment_status=failure&source=mercadopago&auto_redirect=true`,
    pending: `${baseUrl}/admin-login?payment_status=pending&source=mercadopago&auto_redirect=true`,
    webhook: isDevelopment 
      ? null // Em desenvolvimento, não usar webhook (será simulado)
      : `${baseUrl}/api/mercadopago-webhook`
  };
}

// Criar preferência de pagamento para mensalidade
export async function createMonthlyFeePreference(customerData: {
  email: string;
  firstName: string;
  lastName: string;
  phone?: string;
}, monthlyFeeAmount: number = 1.00): Promise<MercadoPagoPreference> {
  try {
    const urls = getEnvironmentUrls();
    
    const preference: Partial<MercadoPagoPreference> = {
      items: [
        {
          id: 'monthly_fee',
          title: 'Mensalidade do Sistema',
          description: 'Pagamento mensal para acesso ao sistema de gerenciamento',
          quantity: 1,
          currency_id: 'BRL',
          unit_price: monthlyFeeAmount,
          category_id: 'services'
        }
      ],
      payer: {
        name: customerData.firstName,
        surname: customerData.lastName,
        email: customerData.email,
      },
      back_urls: {
        success: urls.success,
        failure: urls.failure,
        pending: urls.pending
      },
      auto_return: 'all',
      external_reference: `monthly_fee_${Date.now()}`,
      payment_methods: {
        excluded_payment_methods: [],
        excluded_payment_types: [],
        installments: 12
      },
      statement_descriptor: 'ELEGANCE BEAUTY',
      expires: false
    };

    // Adicionar notification_url apenas em produção
    if (urls.webhook) {
      preference.notification_url = urls.webhook;
    }

    if (customerData.phone) {
      const phoneMatch = customerData.phone.match(/\((\d{2})\)\s*(\d+)/);
      if (phoneMatch && preference.payer) {
        preference.payer.phone = {
          area_code: phoneMatch[1],
          number: phoneMatch[2].replace(/\D/g, '')
        };
      }
    }

    const response = await mercadoPagoRequest('/checkout/preferences', {
      method: 'POST',
      body: JSON.stringify(preference),
    });

    return response;
  } catch (error: any) {
    if (error.message === 'CORS_ERROR') {
      console.warn('⚠️ Erro de CORS ao criar preferência no Mercado Pago. Usando dados simulados.');
      // Retornar preferência simulada
      return {
        id: `sim_preference_${Date.now()}`,
        items: [
          {
            id: 'monthly_fee',
            title: 'Mensalidade do Sistema',
            description: 'Pagamento mensal para acesso ao sistema de gerenciamento',
            quantity: 1,
            currency_id: 'BRL',
            unit_price: monthlyFeeAmount,
            category_id: 'services'
          }
        ],
        init_point: null, // Será redirecionado para checkout local
        sandbox_init_point: null
      };
    }
    throw error;
  }
}

// Verificar status de pagamento
export async function checkMercadoPagoPaymentStatus(paymentId: string): Promise<MercadoPagoPaymentResponse> {
  try {
    const response = await mercadoPagoRequest(`/v1/payments/${paymentId}`);
    return response;
  } catch (error: any) {
    if (error.message === 'CORS_ERROR') {
      console.warn('⚠️ Erro de CORS ao verificar status no Mercado Pago. Usando dados simulados.');
      // Retornar status simulado
      return {
        id: paymentId,
        status: 'approved',
        status_detail: 'accredited',
        date_created: new Date().toISOString(),
        date_approved: new Date().toISOString(),
        operation_type: 'regular_payment',
        issuer_id: '25',
        payment_method_id: 'pix',
        payment_type_id: 'bank_transfer',
        currency_id: 'BRL',
        transaction_amount: 1.00,
        net_received_amount: 0.97,
        total_paid_amount: 1.00,
        fee_details: [
          {
            type: 'mercadopago_fee',
            amount: 0.03,
            fee_payer: 'collector'
          }
        ],
        payer: {
          type: 'guest',
          id: '123456789',
          email: 'cliente@exemplo.com',
          identification: {
            type: 'CPF',
            number: '12345678901'
          },
          first_name: 'Cliente',
          last_name: 'Exemplo'
        },
        metadata: {},
        additional_info: {
          available_balance: 0.97
        },
        order: {},
        external_reference: `monthly_fee_${Date.now()}`,
        transaction_details: {
          net_received_amount: 0.97,
          total_paid_amount: 1.00,
          overpaid_amount: 0
        },
        installments: 1,
        collector_id: 123456789,
        taxes_amount: 0,
        shipping_amount: 0
      } as MercadoPagoPaymentResponse;
    }
    throw error;
  }
}

// Criar sessão de checkout para mensalidade
export async function createMonthlyFeeCheckoutSession(customerData: {
  email: string;
  firstName: string;
  lastName: string;
  phone?: string;
}, monthlyFeeAmount: number = 1.00): Promise<void> {
  try {
    // Criar cliente
    const customer = await createOrGetMercadoPagoCustomer(customerData);
    
    // Criar preferência de pagamento
    const preference = await createMonthlyFeePreference(customerData, monthlyFeeAmount);
    
    // Redirecionar para o checkout na mesma página
    if (preference.init_point) {
      window.location.href = preference.init_point;
    } else if (preference.sandbox_init_point) {
      window.location.href = preference.sandbox_init_point;
    } else {
      // Fallback para checkout local simulado
      console.log('🔄 Redirecionando para checkout local simulado...');
      window.location.href = '/payment-checkout?type=monthly_fee&amount=' + monthlyFeeAmount;
      
      // Em desenvolvimento, simular o webhook após um pequeno delay
      if (import.meta.env.DEV || window.location.hostname === 'localhost') {
        setTimeout(async () => {
          console.log('🔄 Simulando webhook do Mercado Pago em desenvolvimento...');
          await simulateWebhookInDevelopment(customerData, monthlyFeeAmount);
        }, 3000); // 3 segundos de delay para simular o tempo de processamento
      }
    }
  } catch (error: any) {
    console.error('❌ Erro ao criar sessão de checkout:', error);
    throw error;
  }
}

// Função para validar configuração da API
export function validateMercadoPagoConfig(): boolean {
  return !!MERCADOPAGO_ACCESS_TOKEN && MERCADOPAGO_ACCESS_TOKEN !== '$APP_USR-1711998523725095-082916-c5bc7334e276a11fcda43a5d478ad2a4-89655358';
}

// Função para simular webhook em desenvolvimento
export async function simulateWebhookInDevelopment(customerData: {
  email: string;
  firstName: string;
  lastName: string;
  phone?: string;
}, monthlyFeeAmount: number = 1.00) {
  const isDevelopment = import.meta.env.DEV || window.location.hostname === 'localhost';
  
  if (!isDevelopment) {
    return; // Só simular em desenvolvimento
  }

  try {
    // Gerar ID de pagamento simulado
    const simulatedPaymentId = `sim_payment_${Date.now()}`;
    
    // Simular dados de pagamento aprovado
    const simulatedPaymentData = {
      id: simulatedPaymentId,
      status: 'approved',
      status_detail: 'accredited',
      date_created: new Date().toISOString(),
      date_approved: new Date().toISOString(),
      transaction_amount: monthlyFeeAmount,
      currency_id: 'BRL',
      payer: {
        email: customerData.email,
        first_name: customerData.firstName,
        last_name: customerData.lastName
      }
    };

    // Importar função de salvamento
    const { saveApprovedMercadoPagoPayment } = await import('./monthlyFeePayments');
    
    // Salvar pagamento simulado diretamente na tabela
    const { supabase } = await import('@/integrations/supabase/client');
    const currentDate = new Date();
    const referenceMonth = `${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, '0')}-01`;
    const dueDate = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
    
    const { data: paymentRecord, error: paymentError } = await supabase
      .from('monthly_fee_payments')
      .insert({
        customer_name: `${customerData.firstName} ${customerData.lastName}`,
        customer_email: customerData.email,
        customer_phone: customerData.phone,
        amount: simulatedPaymentData.transaction_amount,
        currency: 'BRL',
        status: 'approved',
        payment_method: 'mercadopago',
        mercadopago_payment_id: simulatedPaymentData.id,
        payment_date: simulatedPaymentData.date_approved,
        due_date: dueDate.toISOString().split('T')[0],
        reference_month: referenceMonth,
        metadata: {
          processed_at: new Date().toISOString(),
          source: 'development_simulation',
          simulated: true
        }
      })
      .select()
      .single();

    if (paymentError) {
      console.error('Erro ao salvar pagamento simulado:', paymentError);
      throw paymentError;
    }

    // Adicionar ao histórico
    const { addMonthlyFeeHistory } = await import('./monthlyFeePayments');
    await addMonthlyFeeHistory({
      customerEmail: customerData.email,
      action: 'payment_approved',
      description: `Pagamento simulado aprovado em desenvolvimento - ID: ${simulatedPaymentData.id}`,
      amount: simulatedPaymentData.transaction_amount,
      referenceMonth: referenceMonth
    });

    const result = { success: true, payment: paymentRecord };

    console.log('💡 Webhook simulado em desenvolvimento:', result);
    return result;
  } catch (error) {
    console.error('Erro ao simular webhook:', error);
    throw error;
  }
}

// Função para obter informações de configuração
export function getMercadoPagoConfig() {
  return {
    hasValidToken: validateMercadoPagoConfig(),
    isTestMode: MERCADOPAGO_ACCESS_TOKEN.includes('TEST'),
    apiBaseUrl: API_BASE_URL
  };
}