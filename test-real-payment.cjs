const fetch = require('node-fetch');
const fs = require('fs');

// Lê variáveis de ambiente do arquivo .env
let MERCADO_PAGO_ACCESS_TOKEN = '';
try {
  const envContent = fs.readFileSync('.env', 'utf8');
  const envLines = envContent.split('\n');
  for (const line of envLines) {
    if (line.startsWith('REACT_APP_MERCADOPAGO_ACCESS_TOKEN=')) {
      MERCADO_PAGO_ACCESS_TOKEN = line.split('=')[1].trim();
      break;
    }
  }
} catch (error) {
  console.log('⚠️ Arquivo .env não encontrado, usando variável de ambiente do sistema');
  MERCADO_PAGO_ACCESS_TOKEN = process.env.MERCADO_PAGO_ACCESS_TOKEN;
}
const WEBHOOK_URL = 'https://elegance.saloes.online/api/mercadopago-webhook';
const PAYMENT_ID = '123767521063'; // ID do pagamento real aprovado

async function testRealPayment() {
  console.log('🔍 Testando pagamento real aprovado...');
  console.log(`Payment ID: ${PAYMENT_ID}`);
  console.log('=' .repeat(50));

  try {
    // 1. Consultar o pagamento diretamente na API do Mercado Pago
    console.log('\n1️⃣ Consultando pagamento na API do Mercado Pago...');
    const mpResponse = await fetch(`https://api.mercadopago.com/v1/payments/${PAYMENT_ID}`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${MERCADO_PAGO_ACCESS_TOKEN}`,
        'Content-Type': 'application/json'
      }
    });

    if (mpResponse.ok) {
      const paymentData = await mpResponse.json();
      console.log('✅ Pagamento encontrado na API do Mercado Pago:');
      console.log(`   Status: ${paymentData.status}`);
      console.log(`   Status Detail: ${paymentData.status_detail}`);
      console.log(`   Amount: ${paymentData.transaction_amount}`);
      console.log(`   Currency: ${paymentData.currency_id}`);
      console.log(`   External Reference: ${paymentData.external_reference}`);
      console.log(`   Date Created: ${paymentData.date_created}`);
      console.log(`   Date Approved: ${paymentData.date_approved}`);
    } else {
      console.log(`❌ Erro ao consultar pagamento: ${mpResponse.status} - ${mpResponse.statusText}`);
      const errorText = await mpResponse.text();
      console.log(`   Resposta: ${errorText}`);
      return;
    }

    // 2. Simular notificação do webhook
    console.log('\n2️⃣ Simulando notificação do webhook...');
    const webhookPayload = {
      action: 'payment.updated',
      api_version: 'v1',
      data: {
        id: PAYMENT_ID
      },
      date_created: new Date().toISOString(),
      id: Math.floor(Math.random() * 1000000),
      live_mode: true,
      type: 'payment',
      user_id: '123456789'
    };

    console.log('📤 Enviando notificação para o webhook...');
    const webhookResponse = await fetch(WEBHOOK_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': 'MercadoPago/1.0'
      },
      body: JSON.stringify(webhookPayload)
    });

    console.log(`📥 Resposta do webhook: ${webhookResponse.status} - ${webhookResponse.statusText}`);
    
    if (webhookResponse.ok) {
      const webhookResult = await webhookResponse.json();
      console.log('✅ Webhook processou com sucesso:');
      console.log(`   Status: ${webhookResult.status}`);
      console.log(`   Message: ${webhookResult.message}`);
      if (webhookResult.payment_data) {
        console.log(`   Payment Status: ${webhookResult.payment_data.status}`);
        console.log(`   Amount: ${webhookResult.payment_data.transaction_amount}`);
      }
    } else {
      const errorText = await webhookResponse.text();
      console.log(`❌ Erro no webhook: ${errorText}`);
    }

    // 3. Testar GET do webhook
    console.log('\n3️⃣ Testando saúde do webhook (GET)...');
    const healthResponse = await fetch(WEBHOOK_URL, {
      method: 'GET'
    });

    console.log(`📊 Status do webhook: ${healthResponse.status} - ${healthResponse.statusText}`);
    if (healthResponse.ok) {
      const healthData = await healthResponse.json();
      console.log('✅ Webhook está online e funcionando');
      console.log(`   Message: ${healthData.message}`);
    }

  } catch (error) {
    console.error('❌ Erro durante o teste:', error.message);
  }
}

// Executar o teste
testRealPayment();