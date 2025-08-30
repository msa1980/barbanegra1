import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;
const mercadoPagoAccessToken = process.env.VITE_MERCADO_PAGO_ACCESS_TOKEN;

if (!supabaseUrl || !supabaseKey) {
  console.error('[WEBHOOK] Variáveis do Supabase não configuradas');
}

if (!mercadoPagoAccessToken) {
  console.error('[WEBHOOK] Token do Mercado Pago não configurado');
}

const supabase = createClient(supabaseUrl, supabaseKey);

// Função para verificar o status do pagamento no Mercado Pago
async function checkPaymentStatus(paymentId) {
  try {
    console.log(`[WEBHOOK] Verificando pagamento ${paymentId}`);
    
    const response = await fetch(`https://api.mercadopago.com/v1/payments/${paymentId}`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${mercadoPagoAccessToken}`,
        'Content-Type': 'application/json'
      }
    });

    if (!response.ok) {
      console.error(`[WEBHOOK] Erro na API do Mercado Pago: ${response.status}`);
      return null;
    }

    const paymentData = await response.json();
    console.log(`[WEBHOOK] Status do pagamento: ${paymentData.status}`);
    return paymentData;
  } catch (error) {
    console.error('[WEBHOOK] Erro ao verificar pagamento:', error);
    return null;
  }
}

// Função para salvar pagamento aprovado no Supabase
async function saveApprovedPayment(paymentData) {
  try {
    console.log('[WEBHOOK] Salvando pagamento aprovado no Supabase');
    
    const { data, error } = await supabase
      .from('monthly_fee_payments')
      .upsert({
        payment_id: paymentData.id.toString(),
        status: paymentData.status,
        amount: paymentData.transaction_amount,
        currency: paymentData.currency_id,
        payment_method: paymentData.payment_method_id,
        payer_email: paymentData.payer?.email,
        external_reference: paymentData.external_reference,
        date_approved: paymentData.date_approved,
        updated_at: new Date().toISOString()
      }, {
        onConflict: 'payment_id'
      });

    if (error) {
      console.error('[WEBHOOK] Erro ao salvar no Supabase:', error);
      return false;
    }

    console.log('[WEBHOOK] Pagamento salvo com sucesso:', data);
    return true;
  } catch (error) {
    console.error('[WEBHOOK] Erro ao salvar pagamento:', error);
    return false;
  }
}

export default async function handler(req, res) {
  // Configurar CORS
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  console.log(`[WEBHOOK] Recebida requisição ${req.method} para webhook Mercado Pago`);
  console.log('[WEBHOOK] Headers:', JSON.stringify(req.headers, null, 2));
  console.log('[WEBHOOK] Body:', JSON.stringify(req.body, null, 2));

  // Responder a requisições OPTIONS (preflight)
  if (req.method === 'OPTIONS') {
    console.log('[WEBHOOK] Respondendo a requisição OPTIONS');
    return res.status(200).end();
  }

  // Responder a requisições GET (para teste)
  if (req.method === 'GET') {
    console.log('[WEBHOOK] Respondendo a requisição GET de teste');
    return res.status(200).json({ 
      message: 'Webhook Mercado Pago V5 funcionando!',
      timestamp: new Date().toISOString(),
      environment: process.env.NODE_ENV || 'development'
    });
  }

  // Processar requisições POST (webhook real)
  if (req.method === 'POST') {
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
        
        // Se o pagamento foi aprovado, salvar no banco
        if (paymentData.status === 'approved') {
          console.log('[WEBHOOK] Pagamento aprovado, salvando no banco');
          
          const saved = await saveApprovedPayment(paymentData);
          
          if (saved) {
            console.log('[WEBHOOK] Pagamento salvo com sucesso');
            return res.status(200).json({
              message: 'Payment processed successfully',
              payment_id: paymentId,
              status: paymentData.status
            });
          } else {
            console.log('[WEBHOOK] Erro ao salvar pagamento');
            return res.status(500).json({ error: 'Failed to save payment' });
          }
        } else {
          console.log(`[WEBHOOK] Pagamento não aprovado: ${paymentData.status}`);
          return res.status(200).json({
            message: 'Payment not approved',
            payment_id: paymentId,
            status: paymentData.status
          });
        }
      } else {
        console.log(`[WEBHOOK] Tipo de notificação ignorado: ${type}`);
        return res.status(200).json({ message: 'Notification type ignored' });
      }
    } catch (error) {
      console.error('[WEBHOOK] Erro ao processar webhook:', error);
      return res.status(500).json({ error: 'Internal server error' });
    }
  }

  console.log(`[WEBHOOK] Método não permitido: ${req.method}`);
  return res.status(405).json({ error: 'Method not allowed' });
}