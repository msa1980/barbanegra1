const axios = require('axios');
const crypto = require('crypto');

// Simular exatamente a notificação que falhou
const webhookPayload = {
  "action": "payment.created",
  "api_version": "v1",
  "data": {
    "id": "124389279636"
  },
  "date_created": "2025-08-31T23:23:19Z",
  "id": 124318325580,
  "live_mode": true,
  "type": "payment",
  "user_id": "89655358"
};

async function testWebhookNotification() {
  try {
    console.log('🔔 Testando notificação webhook que falhou...');
    console.log('📋 Payload:', JSON.stringify(webhookPayload, null, 2));
    
    const response = await axios.post('http://localhost:3001/api/mercadopago-webhook', webhookPayload, {
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': 'MercadoPago/1.0'
      },
      timeout: 30000
    });
    
    console.log('✅ Resposta do webhook:');
    console.log('Status:', response.status);
    console.log('Data:', JSON.stringify(response.data, null, 2));
    
  } catch (error) {
    console.error('❌ Erro no teste do webhook:');
    if (error.response) {
      console.error('Status:', error.response.status);
      console.error('Data:', JSON.stringify(error.response.data, null, 2));
      console.error('Headers:', JSON.stringify(error.response.headers, null, 2));
    } else {
      console.error('Erro:', error.message);
    }
  }
}

testWebhookNotification();