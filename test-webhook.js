import axios from 'axios';

const WEBHOOK_URL = 'https://barbanegra.saloes.online/api/mercadopago-webhook';

async function testWebhook() {
  console.log('=== TESTE DO WEBHOOK MERCADO PAGO V5 ===\n');
  console.log(`Testando: ${WEBHOOK_URL}`);
  
  try {
    // Teste GET
    console.log('\n1. Testando GET...');
    const getResponse = await axios.get(WEBHOOK_URL);
    console.log('GET Status:', getResponse.status);
    console.log('GET Response:', getResponse.data);
    
    // Teste POST
    console.log('\n2. Testando POST...');
    const postData = {
      type: 'payment',
      data: {
        id: '123456789'
      }
    };
    
    const postResponse = await axios.post(WEBHOOK_URL, postData, {
      headers: {
        'Content-Type': 'application/json'
      }
    });
    
    console.log('POST Status:', postResponse.status);
    console.log('POST Response:', postResponse.data);
    
  } catch (error) {
    console.log('\nErro no teste:');
    console.log('Status:', error.response?.status);
    console.log('Status Text:', error.response?.statusText);
    console.log('Error code:', error.code);
    if (error.response?.data) {
      console.log('Error data:', typeof error.response.data === 'string' ? error.response.data.substring(0, 200) : error.response.data);
    }
  }
}

testWebhook();