const axios = require('axios');

// Token do Mercado Pago (hardcoded para teste)
const MERCADOPAGO_ACCESS_TOKEN = 'APP_USR-6537048369911507-083118-3dc878c5c7c6cb184ef65b4113d18090-89655358';

async function testMercadoPagoAPI() {
  try {
    console.log('🔍 Testando API do Mercado Pago...');
    console.log('Token disponível:', MERCADOPAGO_ACCESS_TOKEN ? 'SIM' : 'NÃO');
    console.log('Token length:', MERCADOPAGO_ACCESS_TOKEN ? MERCADOPAGO_ACCESS_TOKEN.length : 0);
    
    if (!MERCADOPAGO_ACCESS_TOKEN) {
      console.error('❌ Token do Mercado Pago não encontrado!');
      return;
    }
    
    // Testar com o payment ID específico
    const paymentId = '124389279636';
    console.log(`\n📤 Buscando pagamento ${paymentId}...`);
    
    const response = await axios.get(`https://api.mercadopago.com/v1/payments/${paymentId}`, {
      headers: {
        'Authorization': `Bearer ${MERCADOPAGO_ACCESS_TOKEN}`,
        'Content-Type': 'application/json'
      }
    });
    
    console.log('✅ Resposta da API:');
    console.log('Status:', response.status);
    console.log('Payment Status:', response.data.status);
    console.log('Payment Method:', response.data.payment_method_id);
    console.log('Amount:', response.data.transaction_amount);
    console.log('External Reference:', response.data.external_reference);
    console.log('Customer Email:', response.data.payer?.email);
    console.log('Date Created:', response.data.date_created);
    console.log('Date Approved:', response.data.date_approved);
    
  } catch (error) {
    console.error('❌ Erro ao testar API:');
    if (error.response) {
      console.error('Status:', error.response.status);
      console.error('Data:', error.response.data);
    } else {
      console.error('Erro:', error.message);
    }
  }
}

// Executar teste
testMercadoPagoAPI();