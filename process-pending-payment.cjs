const axios = require('axios');
const crypto = require('crypto');

// Configurações
const WEBHOOK_URL = 'https://barbanegra.saloes.online/api/mercadopago-webhook';
const SECRET_KEY = 'afcba14bbf87b6131af489fa2cb75bf3945f03f371ffbcef897eaa285f9ac0bb';
const PAYMENT_ID = '124389279636'; // ID do pagamento pendente

// Função para gerar assinatura HMAC
function generateSignature(data, secret) {
  return crypto.createHmac('sha256', secret).update(data).digest('hex');
}

// Função para processar o pagamento pendente
async function processPendingPayment() {
  try {
    console.log('🔄 Processando pagamento pendente...');
    console.log('Payment ID:', PAYMENT_ID);
    console.log('Webhook URL:', WEBHOOK_URL);
    
    // Simular notificação do Mercado Pago para pagamento pendente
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
        id: PAYMENT_ID
      }
    };
    
    const payload = JSON.stringify(notificationData);
    const signature = generateSignature(payload, SECRET_KEY);
    
    console.log('\n📤 Enviando notificação para webhook...');
    
    const response = await axios.post(WEBHOOK_URL, notificationData, {
      headers: {
        'Content-Type': 'application/json',
        'x-signature': `sha256=${signature}`,
        'x-request-id': `process-pending-${Date.now()}`
      },
      timeout: 30000
    });
    
    console.log('✅ Resposta do webhook:');
    console.log('Status:', response.status);
    console.log('Data:', response.data);
    
    if (response.status === 200) {
      console.log('\n🎉 Pagamento processado com sucesso!');
      console.log('Verifique o banco de dados para confirmar que o pagamento foi salvo.');
    }
    
  } catch (error) {
    console.error('❌ Erro ao processar pagamento:');
    if (error.response) {
      console.error('Status:', error.response.status);
      console.error('Data:', error.response.data);
    } else {
      console.error('Erro:', error.message);
    }
  }
}

// Executar processamento
processPendingPayment();