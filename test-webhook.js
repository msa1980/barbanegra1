// Teste do webhook do Mercado Pago - Versão atualizada
// Testando diretamente a rota da API sem rewrite

console.log('🔧 Iniciando teste do webhook do Mercado Pago...');

// Testar GET request
console.log('\n1. Testando GET request...');
try {
  const getResponse = await fetch('https://elegance.saloes.online/pages/api/mercadopago-webhook-v3.js', {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json'
    }
  });
  
  console.log('Status GET:', getResponse.status);
  const getText = await getResponse.text();
  console.log('Resposta GET:', getText.substring(0, 200) + '...');
} catch (error) {
  console.error('Erro no GET:', error.message);
}

// Testar POST request
console.log('\n2. Testando POST request...');
try {
  const postResponse = await fetch('https://elegance.saloes.online/pages/api/mercadopago-webhook-v3.js', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      id: 'test_payment_123',
      type: 'payment',
      data: {
        id: 'test_payment_123'
      }
    })
  });
  
  console.log('Status POST:', postResponse.status);
  const postText = await postResponse.text();
  console.log('Resposta POST:', postText);
  
  if (postResponse.status === 200) {
    console.log('✅ Webhook funcionando corretamente!');
  } else {
    console.log('❌ Webhook retornou erro:', postResponse.status);
  }
} catch (error) {
  console.error('Erro no POST:', error.message);
}

// Testar também a rota com rewrite
console.log('\n3. Testando rota com rewrite...');
try {
  const rewriteResponse = await fetch('https://elegance.saloes.online/api/mercadopago-webhook', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      id: 'test_payment_456',
      type: 'payment',
      data: {
        id: 'test_payment_456'
      }
    })
  });
  
  console.log('Status Rewrite POST:', rewriteResponse.status);
  const rewriteText = await rewriteResponse.text();
  console.log('Resposta Rewrite POST:', rewriteText);
  
  if (rewriteResponse.status === 200) {
    console.log('✅ Webhook com rewrite funcionando!');
  } else {
    console.log('❌ Webhook com rewrite retornou erro:', rewriteResponse.status);
  }
} catch (error) {
  console.error('Erro no POST com rewrite:', error.message);
}

console.log('\n🏁 Teste concluído!');