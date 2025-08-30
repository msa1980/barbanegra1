const axios = require('axios');

const WEBHOOK_URL = 'https://elegance.saloes.online/api/mercadopago-webhook';

async function testWebhook() {
  try {
    console.log('=== Testando webhook do Mercado Pago V4 (vite-plugin-vercel) ===');
    console.log('URL:', WEBHOOK_URL);
    
    // Teste GET primeiro
    console.log('\n1. Testando GET...');
    const getResponse = await axios.get(WEBHOOK_URL, { timeout: 10000 });
    console.log('GET Status:', getResponse.status);
    console.log('GET Response:', getResponse.data);
    
    // Teste POST
    console.log('\n2. Testando POST...');
    const postResponse = await axios.post(WEBHOOK_URL, {
      type: 'payment',
      data: {
        id: '123456789'
      }
    }, {
      headers: {
        'Content-Type': 'application/json'
      },
      timeout: 10000
    });
    
    console.log('POST Status:', postResponse.status);
    console.log('POST Response:', postResponse.data);
    
  } catch (error) {
    console.error('\nErro no teste:');
    console.error('Status:', error.response?.status);
    console.error('Status Text:', error.response?.statusText);
    if (error.response?.data) {
      console.error('Response data:', error.response.data);
    }
    if (error.code) {
      console.error('Error code:', error.code);
    }
  }
}

testWebhook();