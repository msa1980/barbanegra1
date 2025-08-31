const axios = require('axios');
const crypto = require('crypto');

// Configurações
const WEBHOOK_URL = 'https://barbanegra.saloes.online/api/mercadopago-webhook';
const SECRET_KEY = 'afcba14bbf87b6131af489fa2cb75bf3945f03f371ffbcef897eaa285f9ac0bb';

// Simular dados de um pagamento real do Mercado Pago
const mockPaymentData = {
  id: Date.now(), // ID único para teste
  date_created: new Date().toISOString(),
  date_approved: new Date().toISOString(),
  last_updated: new Date().toISOString(),
  money_release_date: new Date().toISOString(),
  payment_method_id: 'pix',
  payment_type_id: 'bank_transfer',
  status: 'approved',
  status_detail: 'accredited',
  currency_id: 'BRL',
  description: 'Mensalidade - Teste Webhook',
  collector_id: 123456789,
  payer: {
    id: 987654321,
    email: 'teste@webhook.com',
    identification: {
      type: 'CPF',
      number: '12345678901'
    },
    type: 'registered',
    first_name: 'Teste',
    last_name: 'Webhook'
  },
  metadata: {},
  additional_info: {
    available_balance: null,
    nsu_processadora: null
  },
  order: {},
  external_reference: `monthly_fee_${Date.now()}`,
  transaction_amount: 50.00,
  transaction_amount_refunded: 0,
  coupon_amount: 0,
  differential_pricing_id: null,
  deduction_schema: null,
  transaction_details: {
    payment_method_reference_id: null,
    net_received_amount: 48.21,
    total_paid_amount: 50.00,
    overpaid_amount: 0,
    external_resource_url: null,
    installment_amount: 50.00,
    financial_institution: null,
    payable_deferral_period: null,
    acquirer_reference: null
  },
  fee_details: [
    {
      type: 'mercadopago_fee',
      amount: 1.79,
      fee_payer: 'collector'
    }
  ],
  charges_details: [],
  captured: true,
  binary_mode: false,
  call_for_authorize_id: null,
  statement_descriptor: null,
  card: {},
  notification_url: WEBHOOK_URL,
  refunds: [],
  processing_mode: 'aggregator',
  merchant_account_id: null,
  acquirer: null,
  merchant_number: null,
  acquirer_reconciliation: []
};

// Função para gerar assinatura HMAC
function generateSignature(data, secret) {
  return crypto.createHmac('sha256', secret).update(data).digest('hex');
}

// Função para testar o webhook
async function testWebhook() {
  try {
    console.log('🚀 Testando webhook do Mercado Pago...');
    console.log('URL:', WEBHOOK_URL);
    console.log('Payment ID:', mockPaymentData.id);
    console.log('External Reference:', mockPaymentData.external_reference);
    
    // Usar o ID de pagamento real do problema reportado
    const realPaymentId = '124389279636'; // ID do pagamento que não foi processado
    
    // Simular notificação do Mercado Pago
    const notificationData = {
      id: Date.now(),
      live_mode: true,
      type: 'payment',
      date_created: new Date().toISOString(),
      application_id: 123456789,
      user_id: 987654321,
      version: 1,
      api_version: 'v1',
      action: 'payment.updated',
      data: {
        id: realPaymentId
      }
    };
    
    const payload = JSON.stringify(notificationData);
    const signature = generateSignature(payload, SECRET_KEY);
    
    console.log('\n📤 Enviando notificação webhook...');
    
    const response = await axios.post(WEBHOOK_URL, notificationData, {
      headers: {
        'Content-Type': 'application/json',
        'x-signature': `sha256=${signature}`,
        'x-request-id': `webhook-test-${Date.now()}`
      },
      timeout: 30000
    });
    
    console.log('✅ Resposta do webhook:');
    console.log('Status:', response.status);
    console.log('Data:', response.data);
    
  } catch (error) {
    console.error('❌ Erro ao testar webhook:');
    if (error.response) {
      console.error('Status:', error.response.status);
      console.error('Data:', error.response.data);
    } else {
      console.error('Erro:', error.message);
    }
  }
}

// Executar teste
testWebhook();