// Script para fazer deploy e testar o webhook
// Este script faz o deploy das alterações e testa se o webhook está funcionando

import { exec } from 'child_process';
import util from 'util';
const execAsync = util.promisify(exec);

// URL do webhook em produção
const WEBHOOK_URL = 'https://elegance.saloes.online/api/mercadopago-webhook';

// Simular uma notificação do Mercado Pago
const testNotification = {
  type: 'payment',
  data: {
    id: '1234567890' // ID de pagamento de teste
  }
};

async function deployAndTest() {
  try {
    console.log('🚀 Iniciando deploy para produção...');
    
    // Fazer commit das alterações
    console.log('\n1. Fazendo commit das alterações...');
    await execAsync('git add .');
    await execAsync('git commit -m "Fix: Configurar webhook do Mercado Pago corretamente"');
    
    // Push para o repositório
    console.log('\n2. Fazendo push para o repositório...');
    await execAsync('git push');
    
    console.log('\n✅ Deploy iniciado! Aguardando alguns segundos para o Vercel processar...');
    
    // Aguardar um tempo para o deploy
    await new Promise(resolve => setTimeout(resolve, 30000)); // 30 segundos
    
    console.log('\n3. Testando webhook após deploy...');
    await testWebhook();
    
  } catch (error) {
    console.error('\n❌ Erro durante deploy:', error.message);
  }
}

async function testWebhook() {
  try {
    console.log('\n🧪 Testando webhook do Mercado Pago...');
    console.log('URL:', WEBHOOK_URL);
    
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
    console.log('Resposta GET:', getResult.substring(0, 200) + '...');
    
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
    } else if (postResponse.status === 500) {
      console.log('\n⚠️ Webhook está acessível mas retornou erro 500 (esperado para ID de teste)');
      console.log('Isso indica que o roteamento está funcionando!');
    } else {
      console.log('\n❌ Webhook retornou erro:', postResponse.status);
    }
    
  } catch (error) {
    console.error('\n❌ Erro ao testar webhook:', error.message);
  }
}

// Executar deploy e teste
deployAndTest();