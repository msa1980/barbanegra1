// Webhook do Mercado Pago para Vercel com vite-plugin-vercel
import { createClient } from '@supabase/supabase-js';

// Configuração do Supabase
const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;
const supabase = createClient(supabaseUrl, supabaseKey);

// Configuração do Mercado Pago
const MERCADO_PAGO_ACCESS_TOKEN = process.env.VITE_MERCADO_PAGO_ACCESS_TOKEN;

// Função para verificar status do pagamento no Mercado Pago
async function checkMercadoPagoPaymentStatus(paymentId) {
  try {
    console.log(`[WEBHOOK] Verificando pagamento ${paymentId} no Mercado Pago`);
    
    const response = await fetch(`https://api.mercadopago.com/v1/payments/${paymentId}`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${MERCADO_PAGO_ACCESS_TOKEN}`,
        'Content-Type': 'application/json'
      }
    });

    if (!response.ok) {
      console.error(`[WEBHOOK] Erro ao consultar MP: ${response.status} ${response.statusText}`);
      return null;
    }

    const paymentData = await response.json();
    console.log(`[WEBHOOK] Status do pagamento ${paymentId}: ${paymentData.status}`);
    
    return paymentData;
  } catch (error) {
    console.error('[WEBHOOK] Erro ao verificar pagamento no MP:', error);
    return null;
  }
}

// Função para salvar pagamento aprovado no Supabase
async function saveApprovedPayment(paymentData) {
  try {
    console.log(`[WEBHOOK] Salvando pagamento aprovado: ${paymentData.id}`);
    
    const { data, error } = await supabase
      .from('payments')
      .upsert({
        mercadopago_payment_id: paymentData.id.toString(),
        status: paymentData.status,
        amount: paymentData.transaction_amount,
        currency: paymentData.currency_id,
        payment_method: paymentData.payment_method_id,
        payer_email: paymentData.payer?.email,
        external_reference: paymentData.external_reference,
        date_approved: paymentData.date_approved,
        updated_at: new Date().toISOString()
      }, {
        onConflict: 'mercadopago_payment_id'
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

// Handler principal do webhook
export default async function handler(req, res) {
  // CORS headers
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  console.log(`[WEBHOOK] ${req.method} ${req.url}`);
  console.log('[WEBHOOK] Headers:', JSON.stringify(req.headers, null, 2));
  console.log('[WEBHOOK] Body:', JSON.stringify(req.body, null, 2));

  // Handle preflight OPTIONS request
  if (req.method === 'OPTIONS') {
    console.log('[WEBHOOK] Respondendo OPTIONS');
    return res.status(200).json({ message: 'CORS OK' });
  }

  // Handle GET request for testing
  if (req.method === 'GET') {
    console.log('[WEBHOOK] Respondendo GET - Webhook ativo');
    return res.status(200).json({ 
      message: 'Webhook do Mercado Pago ativo',
      timestamp: new Date().toISOString(),
      version: 'v4-vite-plugin-vercel'
    });
  }

  // Handle POST request (webhook notification)
  if (req.method === 'POST') {
    try {
      const { type, data } = req.body;
      
      console.log(`[WEBHOOK] Notificação recebida - Tipo: ${type}`);
      
      // Processar apenas notificações de pagamento
      if (type === 'payment') {
        const paymentId = data?.id;
        
        if (!paymentId) {
          console.log('[WEBHOOK] ID do pagamento não encontrado');
          return res.status(400).json({ error: 'Payment ID not found' });
        }

        // Verificar status do pagamento no Mercado Pago
        const paymentData = await checkMercadoPagoPaymentStatus(paymentId);
        
        if (!paymentData) {
          console.log('[WEBHOOK] Não foi possível obter dados do pagamento');
          return res.status(500).json({ error: 'Failed to get payment data' });
        }

        // Se o pagamento foi aprovado, salvar no banco
        if (paymentData.status === 'approved') {
          const saved = await saveApprovedPayment(paymentData);
          
          if (saved) {
            console.log('[WEBHOOK] Pagamento processado com sucesso');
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

  // Method not allowed
  console.log(`[WEBHOOK] Método não permitido: ${req.method}`);
  return res.status(405).json({ error: 'Method not allowed' });
}