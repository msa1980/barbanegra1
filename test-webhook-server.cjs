const express = require('express');
const cors = require('cors');
const { createClient } = require('@supabase/supabase-js');
const fetch = require('node-fetch');

// Token correto do .env
const HARDCODED_TOKEN = 'APP_USR-6537048369911507-083118-3dc878c5c7c6cb184ef65b4113d18090-89655358';

const app = express();
const PORT = 3001;

// Middleware
app.use(cors());
app.use(express.json());

// Configuração do Supabase
const supabaseUrl = process.env.VITE_SUPABASE_URL || 'https://xgvgrmkvlibypfzgveab.supabase.co';
const supabaseKey = process.env.VITE_SUPABASE_PUBLISHABLE_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InhndmdybWt2bGlieXBmemd2ZWFiIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTY0MTkyNDUsImV4cCI6MjA3MTk5NTI0NX0.ZEj_FAbtL-QMmqixTpB8KC5zN70VSyXjhaiRux7VeBU';
const supabase = createClient(supabaseUrl, supabaseKey);

// Token do Mercado Pago
const MERCADOPAGO_ACCESS_TOKEN = HARDCODED_TOKEN;

// Função para verificar o status do pagamento no Mercado Pago
async function checkPaymentStatus(paymentId) {
  try {
    console.log(`[WEBHOOK] Verificando pagamento ${paymentId}`);
    console.log(`[WEBHOOK] Token disponível: ${MERCADOPAGO_ACCESS_TOKEN ? 'SIM' : 'NÃO'}`);
    console.log(`[WEBHOOK] Token length: ${MERCADOPAGO_ACCESS_TOKEN ? MERCADOPAGO_ACCESS_TOKEN.length : 0}`);
    
    if (!MERCADOPAGO_ACCESS_TOKEN) {
      console.error('[WEBHOOK] Token do Mercado Pago não encontrado!');
      return null;
    }
    
    const response = await fetch(`https://api.mercadopago.com/v1/payments/${paymentId}`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${MERCADOPAGO_ACCESS_TOKEN}`,
        'Content-Type': 'application/json'
      }
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error(`[WEBHOOK] Erro na API do Mercado Pago: ${response.status} - ${errorText}`);
      
      if (response.status === 404) {
        return {
          id: paymentId,
          status: 'not_found',
          message: `Pagamento ${paymentId} não encontrado. Verifique se o ID está correto.`
        };
      }
      
      return null;
    }

    const paymentData = await response.json();
    console.log(`[WEBHOOK] Status do pagamento: ${paymentData.status}`);
    console.log(`[WEBHOOK] Dados completos:`, JSON.stringify(paymentData, null, 2));
    return paymentData;
  } catch (error) {
    console.error('[WEBHOOK] Erro ao verificar pagamento:', error);
    return null;
  }
}

// Rota do webhook
app.post('/api/mercadopago-webhook', async (req, res) => {
  console.log(`[WEBHOOK] Recebida requisição POST para webhook Mercado Pago`);
  console.log('[WEBHOOK] Headers:', JSON.stringify(req.headers, null, 2));
  console.log('[WEBHOOK] Body:', JSON.stringify(req.body, null, 2));

  try {
    const { type, data } = req.body;
    
    console.log(`[WEBHOOK] Tipo de notificação: ${type}`);
    
    if (type === 'payment') {
      const paymentId = data?.id;
      
      if (!paymentId) {
        console.log('[WEBHOOK] ID do pagamento não encontrado');
        return res.status(400).json({ error: 'Payment ID not found' });
      }
      
      console.log(`[WEBHOOK] Processando pagamento ID: ${paymentId}`);
      
      // Verificar status do pagamento
      const paymentData = await checkPaymentStatus(paymentId);
      
      if (!paymentData) {
        console.log('[WEBHOOK] Erro ao obter dados do pagamento');
        return res.status(500).json({ error: 'Failed to get payment data' });
      }
      
      // Lidar com pagamentos não encontrados
      if (paymentData.status === 'not_found') {
        console.log('[WEBHOOK] Pagamento não encontrado');
        return res.status(404).json({
          message: 'Payment not found',
          payment_id: paymentId,
          status: 'not_found',
          info: paymentData.message
        });
      }
      
      console.log(`[WEBHOOK] Pagamento processado com sucesso: ${paymentData.status}`);
      return res.status(200).json({
        message: 'Payment processed successfully',
        payment_id: paymentId,
        status: paymentData.status,
        payment_data: paymentData
      });
    } else {
      console.log(`[WEBHOOK] Tipo de notificação ignorado: ${type}`);
      return res.status(200).json({ message: 'Notification type ignored' });
    }
  } catch (error) {
    console.error('[WEBHOOK] Erro ao processar webhook:', error);
    return res.status(500).json({ error: 'Internal server error', details: error.message });
  }
});

// Rota de teste
app.get('/api/mercadopago-webhook', (req, res) => {
  res.json({ 
    message: 'Webhook Mercado Pago funcionando!',
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || 'development'
  });
});

app.listen(PORT, () => {
  console.log(`🚀 Servidor de teste do webhook rodando na porta ${PORT}`);
  console.log(`📡 Webhook URL: http://localhost:${PORT}/api/mercadopago-webhook`);
});