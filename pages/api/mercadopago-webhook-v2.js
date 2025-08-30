// Webhook do Mercado Pago para processar notificações de pagamento
// Versão CommonJS para compatibilidade com Vercel

const { createClient } = require('@supabase/supabase-js');

// Configuração do Supabase - usar variáveis de ambiente do servidor
const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || 'https://hfrlcolvnqhombilvulh.supabase.co';
const supabaseKey = process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_PUBLISHABLE_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imhmcmxjb2x2bnFob21iaWx2dWxoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTU3OTI0MjcsImV4cCI6MjA3MTM2ODQyN30.R-n2HRUMh51_AxAtFPKGQ9DiIjpEcIp8wLQw-1wmW8g';
const supabase = createClient(supabaseUrl, supabaseKey);

// Token do Mercado Pago - usar variáveis de ambiente do servidor
const MERCADOPAGO_ACCESS_TOKEN = process.env.MERCADOPAGO_ACCESS_TOKEN || process.env.VITE_MERCADOPAGO_ACCESS_TOKEN || process.env.REACT_APP_MERCADOPAGO_ACCESS_TOKEN;

// Log para debug em produção
console.log('🔧 Webhook Mercado Pago V2 iniciado:', {
  supabaseUrl: supabaseUrl ? 'Configurado' : 'Não configurado',
  mercadoPagoToken: MERCADOPAGO_ACCESS_TOKEN ? 'Configurado' : 'Não configurado',
  environment: process.env.NODE_ENV || 'development'
});

// Função para verificar status do pagamento no Mercado Pago
async function checkMercadoPagoPaymentStatus(paymentId) {
  try {
    const response = await fetch(`https://api.mercadopago.com/v1/payments/${paymentId}`, {
      headers: {
        'Authorization': `Bearer ${MERCADOPAGO_ACCESS_TOKEN}`,
        'Content-Type': 'application/json'
      }
    });
    
    if (!response.ok) {
      throw new Error(`Erro na API do Mercado Pago: ${response.status}`);
    }
    
    return await response.json();
  } catch (error) {
    console.error('Erro ao verificar status do pagamento:', error);
    throw error;
  }
}

// Função para salvar pagamento aprovado
async function saveApprovedPayment(paymentData) {
  try {
    // Calcular data de expiração (30 dias a partir de agora)
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 30);
    
    // Verificar se o pagamento já existe
    const { data: existingPayment } = await supabase
      .from('monthly_fee_payments')
      .select('id')
      .eq('mercadopago_payment_id', paymentData.id)
      .single();
    
    if (existingPayment) {
      console.log('Pagamento já processado anteriormente:', paymentData.id);
      return { success: true, message: 'Pagamento já processado' };
    }
    
    // Inserir na tabela monthly_fee_payments
    const { data: paymentRecord, error: paymentError } = await supabase
      .from('monthly_fee_payments')
      .insert({
        customer_name: `${paymentData.payer.first_name || ''} ${paymentData.payer.last_name || ''}`.trim() || 'Cliente',
        customer_email: paymentData.payer.email,
        amount: paymentData.transaction_amount,
        currency: paymentData.currency_id,
        status: 'approved',
        payment_method: 'mercadopago',
        mercadopago_payment_id: paymentData.id,
        payment_date: paymentData.date_approved || paymentData.date_created,
        due_date: expiresAt.toISOString().split('T')[0],
        reference_month: new Date().toISOString().substring(0, 7),
        notes: `Pagamento processado via webhook V2 - Status: ${paymentData.status}`,
        metadata: {
          mercadopago_response: {
            status: paymentData.status,
            status_detail: paymentData.status_detail,
            payment_method_id: paymentData.payment_method_id,
            payment_type_id: paymentData.payment_type_id,
            external_reference: paymentData.external_reference
          },
          webhook_version: 'v2',
          processed_at: new Date().toISOString()
        }
      })
      .select()
      .single();
    
    if (paymentError) {
      throw new Error(`Erro ao inserir pagamento: ${paymentError.message}`);
    }
    
    // Adicionar ao histórico
    const { error: historyError } = await supabase
      .from('monthly_fee_history')
      .insert({
        customer_email: paymentData.payer.email,
        action: 'payment_approved',
        description: `Pagamento aprovado via webhook V2 do Mercado Pago - ID: ${paymentData.id}`,
        amount: paymentData.transaction_amount,
        reference_month: new Date().toISOString().substring(0, 7),
        source: 'mercadopago_webhook_v2'
      });
    
    if (historyError) {
      console.error('Erro ao inserir histórico:', historyError);
      // Não falha a operação por causa do histórico
    }
    
    console.log('Pagamento salvo com sucesso via webhook V2:', paymentRecord);
    return { success: true, paymentRecord };
  } catch (error) {
    console.error('Erro ao salvar pagamento aprovado:', error);
    return { success: false, error: error.message };
  }
}

// Handler principal do webhook
module.exports = async function handler(req, res) {
  // Configurar headers CORS
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Requested-With');
  
  // Log detalhado para debug
  console.log('🔔 Webhook V2 recebido:', {
    method: req.method,
    url: req.url,
    headers: req.headers,
    body: req.body,
    timestamp: new Date().toISOString(),
    userAgent: req.headers['user-agent']
  });
  
  // Responder a requisições OPTIONS (preflight)
  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }
  
  // Permitir GET para testes do Mercado Pago
  if (req.method === 'GET') {
    return res.status(200).json({ 
      message: 'Webhook V2 endpoint ativo', 
      timestamp: new Date().toISOString(),
      version: '2.0'
    });
  }
  
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Método não permitido. Use POST para notificações.' });
  }
  
  try {
    const { type, data } = req.body;
    
    console.log('Processando notificação:', { type, data });
    
    // Processar apenas notificações de pagamento
    if (type === 'payment') {
      const paymentId = data.id;
      
      if (!paymentId) {
        return res.status(400).json({ error: 'ID do pagamento não fornecido' });
      }
      
      // Verificar o status atual do pagamento
      const paymentData = await checkMercadoPagoPaymentStatus(paymentId);
      
      console.log('Status do pagamento:', paymentData.status);
      
      // Processar apenas pagamentos aprovados
      if (paymentData.status === 'approved') {
        // Salvar o pagamento aprovado
        const result = await saveApprovedPayment(paymentData);
        
        if (result.success) {
          console.log('Pagamento processado com sucesso via webhook V2:', paymentId);
          return res.status(200).json({ 
            message: 'Pagamento processado com sucesso',
            paymentId: paymentId,
            version: 'v2'
          });
        } else {
          console.error('Erro ao processar pagamento:', result.error);
          return res.status(500).json({ error: 'Erro ao processar pagamento' });
        }
      } else {
        console.log('Pagamento não aprovado, status:', paymentData.status);
        return res.status(200).json({ 
          message: 'Pagamento não aprovado',
          status: paymentData.status
        });
      }
    } else {
      console.log('Tipo de notificação não processada:', type);
      return res.status(200).json({ message: 'Tipo de notificação não processada' });
    }
    
  } catch (error) {
    console.error('Erro no webhook V2 do Mercado Pago:', error);
    return res.status(500).json({ 
      error: 'Erro interno do servidor',
      message: error.message,
      version: 'v2'
    });
  }
};

// Configuração para Vercel
module.exports.config = {
  api: {
    bodyParser: {
      sizeLimit: '1mb',
    },
  },
};