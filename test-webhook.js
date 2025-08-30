// Script para testar o webhook do Mercado Pago
// Este script simula uma notificação do Mercado Pago para testar se o webhook está funcionando

// URL do webhook em produção
const WEBHOOK_URL = 'https://elegance.saloes.online/api/mercadopago-webhook';

// Simular uma notificação do Mercado Pago
const testNotification = {
  type: 'payment',
  data: {
    id: '1234567890' // ID de pagamento de teste
  }
};

async function testWebhook() {
  try {
    console.log('🧪 Testando webhook do Mercado Pago...');
    console.log('URL:', WEBHOOK_URL);
    console.log('Payload:', JSON.stringify(testNotification, null, 2));
    
    // Primeiro, testar se o endpoint está acessível com GET
    console.log('\n1. Testando acesso GET ao webhook...');
    const getResponse = await fetch(WEBHOOK_URL, {
      method: 'GET',
      headers: {
        'User-Agent': 'MercadoPago-Test/1.0'
      }
    });
    
    console.log('Status GET:', getResponse.status);
    const getResult = await getResponse.text();
    console.log('Resposta GET:', getResult);
    
    // Agora testar com POST (simulando notificação)
    console.log('\n2. Testando notificação POST...');
    const postResponse = await fetch(WEBHOOK_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': 'MercadoPago/1.0'
      },
      body: JSON.stringify(testNotification)
    });
    
    console.log('Status POST:', postResponse.status);
    const postResult = await postResponse.text();
    console.log('Resposta POST:', postResult);
    
    if (postResponse.status === 200) {
      console.log('\n✅ Webhook está funcionando corretamente!');
    } else {
      console.log('\n❌ Webhook retornou erro:', postResponse.status);
    }
    
  } catch (error) {
    console.error('\n❌ Erro ao testar webhook:', error.message);
    
    if (error.code === 'ENOTFOUND') {
      console.log('\n🔍 Possíveis causas:');
      console.log('- Domínio não está acessível');
      console.log('- DNS não está configurado corretamente');
      console.log('- Servidor está offline');
    } else if (error.code === 'ECONNREFUSED') {
      console.log('\n🔍 Possíveis causas:');
      console.log('- Servidor não está rodando');
      console.log('- Porta não está aberta');
      console.log('- Firewall bloqueando conexão');
    }
  }
}

// Executar teste
testWebhook();