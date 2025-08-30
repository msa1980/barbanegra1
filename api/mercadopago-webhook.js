// Webhook do Mercado Pago para Vercel
// Estrutura correta para projetos Vite

const { createClient } = require('@supabase/supabase-js');

// Configuração do Supabase
const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || 'https://hfrlcolvnqhombilvulh.supabase.co';
const supabaseKey = process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_PUBLISHABLE_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imhmcmxjb2x2bnFob21iaWx2dWxoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTU3OTI0MjcsImV4cCI6MjA3MTM2ODQyN30.R-n2HRUMh51_AxAtFPKGQ9DiIjpEcIp8wLQw-1wmW8g';
const supabase = createClient(supabaseUrl, supabaseKey);

// Token do Mercado Pago
const MERCADOPAGO_ACCESS_TOKEN = process.env.MERCADOPAGO_ACCESS_TOKEN || process.env.VITE_MERCADOPAGO_ACCESS_TOKEN;

console.log('🔧 Webhook Mercado Pago (API folder) iniciado:', {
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
      .select('*')
      .eq('payment_id', paymentData.id)
      .single();
    
    if (existingPayment) {
      console.log('⚠️ Pagamento já processado:', paymentData.id);
      return existingPayment;
    }
    
    // Inserir novo pagamento
    const { data, error } = await supabase
      .from('monthly_fee_payments')
      .insert({
        payment_id: paymentData.id,
        amount: paymentData.transaction_amount,
        status: 'approved',
        payment_method: 'mercadopago',
        expires_at: expiresAt.toISOString(),
        created_at: new Date().toISOString(),
        payment_data: paymentData
      })
      .select()
      .single();
    
    if (error) {
      console.error('❌ Erro ao salvar pagamento:', error);
      throw error;
    }
    
    console.log('✅ Pagamento salvo com sucesso:', data);
    return data;
  } catch (error) {
    console.error('❌ Erro ao processar pagamento aprovado:', error);
    throw error;
  }
}

// Handler principal do webhook
module.exports = async (req, res) => {
  console.log('🔧 Webhook - Método:', req.method);
  console.log('🔧 Webhook - Headers:', req.headers);
  
  // Configurar CORS
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Requested-With');
  
  // Responder OPTIONS para CORS preflight
  if (req.method === 'OPTIONS') {
    console.log('✅ Webhook - Respondendo OPTIONS');
    return res.status(200).end();
  }
  
  // Responder GET para teste
  if (req.method === 'GET') {
    console.log('✅ Webhook - Respondendo GET');
    return res.status(200).json({ 
      message: 'Webhook Mercado Pago funcionando (API folder)',
      timestamp: new Date().toISOString(),
      method: 'GET'
    });
  }
  
  // Processar POST (notificações do Mercado Pago)
  if (req.method === 'POST') {
    console.log('✅ Webhook - Processando POST');
    console.log('📦 Body:', req.body);
    
    try {
      const { type, data } = req.body;
      
      if (type === 'payment' && data && data.id) {
        console.log('💳 Processando notificação de pagamento:', data.id);
        
        // Verificar status do pagamento no Mercado Pago
        const paymentData = await checkMercadoPagoPaymentStatus(data.id);
        console.log('📊 Status do pagamento:', paymentData.status);
        
        if (paymentData.status === 'approved') {
          await saveApprovedPayment(paymentData);
          console.log('✅ Pagamento aprovado processado com sucesso');
        } else {
          console.log('⏳ Pagamento ainda não aprovado:', paymentData.status);
        }
      }
      
      return res.status(200).json({
        message: 'Notificação processada com sucesso',
        timestamp: new Date().toISOString(),
        type: type,
        processed: true
      });
    } catch (error) {
      console.error('❌ Erro no webhook:', error);
      return res.status(500).json({ 
        error: 'Erro interno do servidor',
        message: error.message 
      });
    }
  }
  
  // Método não permitido
  console.log('❌ Webhook - Método não permitido:', req.method);
  return res.status(405).json({ 
    error: 'Método não permitido',
    allowed: ['GET', 'POST', 'OPTIONS']
  });
};