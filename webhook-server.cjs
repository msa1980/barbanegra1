// Servidor Express para webhook do Mercado Pago
const express = require('express');
const cors = require('cors');
const { createClient } = require('@supabase/supabase-js');

const app = express();
const PORT = process.env.WEBHOOK_PORT || 3001;

// Configuração do Supabase
const supabaseUrl = process.env.VITE_SUPABASE_URL || 'https://xgvgrmkvlibypfzgveab.supabase.co';
const supabaseKey = process.env.VITE_SUPABASE_PUBLISHABLE_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InhndmdybWt2bGlieXBmemd2ZWFiIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTY0MTkyNDUsImV4cCI6MjA3MTk5NTI0NX0.ZEj_FAbtL-QMmqixTpB8KC5zN70VSyXjhaiRux7VeBU';
const supabase = createClient(supabaseUrl, supabaseKey);

// Token do Mercado Pago
const MERCADOPAGO_ACCESS_TOKEN = process.env.VITE_MERCADOPAGO_ACCESS_TOKEN || process.env.REACT_APP_MERCADOPAGO_ACCESS_TOKEN || 'APP_USR-1711998523725095-082916-c5bc7334e276a11fcda43a5d478ad2a4-89655358';

// Middlewares
app.use(cors());
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));

// Função para verificar status do pagamento no Mercado Pago
async function checkMercadoPagoPaymentStatus(paymentId) {
  try {
    // Simulação para desenvolvimento - se o ID for 123456, simular pagamento aprovado
    if (paymentId === '123456') {
      console.log('🧪 Simulando pagamento aprovado para desenvolvimento');
      return {
        id: '123456',
        status: 'approved',
        status_detail: 'accredited',
        transaction_amount: 50.00,
        payer: {
          first_name: 'Cliente',
          last_name: 'Teste',
          email: 'teste@exemplo.com'
        },
        date_approved: new Date().toISOString(),
        date_created: new Date().toISOString()
      };
    }
    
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
    
    const currentDate = new Date();
    const referenceMonth = `${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, '0')}-01`;
    
    // Inserir na tabela monthly_fee_payments
    const { data: paymentRecord, error: paymentError } = await supabase
      .from('monthly_fee_payments')
      .insert({
        customer_name: `${paymentData.payer.first_name} ${paymentData.payer.last_name}`,
        customer_email: paymentData.payer.email,
        amount: paymentData.transaction_amount,
        currency: paymentData.currency_id,
        status: 'approved',
        payment_method: 'mercadopago',
        mercadopago_payment_id: paymentData.id,
        payment_date: paymentData.date_approved,
        due_date: expiresAt.toISOString().split('T')[0],
        reference_month: referenceMonth,
        metadata: {
          processed_at: new Date().toISOString(),
          source: 'mercadopago_webhook',
          payment_method_id: paymentData.payment_method_id,
          payment_type_id: paymentData.payment_type_id
        }
      })
      .select()
      .single();

    if (paymentError) {
      console.error('Erro ao salvar pagamento:', paymentError);
      return { success: false, error: paymentError.message };
    }

    // Adicionar ao histórico
    const { error: historyError } = await supabase
      .from('monthly_fee_history')
      .insert({
        customer_email: paymentData.payer.email,
        action: 'payment_approved',
        description: `Pagamento aprovado via Mercado Pago - ID: ${paymentData.id}`,
        amount: paymentData.transaction_amount,
        reference_month: referenceMonth,
        metadata: {
          source: 'mercadopago_webhook',
          timestamp: new Date().toISOString()
        }
      });

    if (historyError) {
      console.error('Erro ao salvar histórico:', historyError);
    }

    console.log('Pagamento salvo com sucesso:', paymentRecord);
    return { success: true, payment: paymentRecord };
  } catch (error) {
    console.error('Erro ao salvar pagamento aprovado:', error);
    return { success: false, error: error.message };
  }
}

// Endpoint do webhook
app.post('/webhook/mercadopago', async (req, res) => {
  try {
    console.log('Webhook do Mercado Pago recebido:', req.body);
    
    const { type, data } = req.body;
    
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
        // Verificar se o pagamento já foi processado
        const { data: existingPayment } = await supabase
          .from('monthly_fee_payments')
          .select('id')
          .eq('mercadopago_payment_id', paymentId)
          .single();
        
        if (existingPayment) {
          console.log('Pagamento já processado anteriormente:', paymentId);
          return res.status(200).json({ message: 'Pagamento já processado' });
        }
        
        // Salvar o pagamento aprovado
        const result = await saveApprovedPayment(paymentData);
        
        if (result.success) {
          console.log('Pagamento processado com sucesso via webhook:', paymentId);
          return res.status(200).json({ 
            message: 'Pagamento processado com sucesso',
            paymentId: paymentId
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
    console.error('Erro no webhook do Mercado Pago:', error);
    return res.status(500).json({ 
      error: 'Erro interno do servidor',
      message: error.message
    });
  }
});

// Endpoint de teste
app.get('/webhook/mercadopago', (req, res) => {
  res.json({ 
    message: 'Webhook endpoint ativo', 
    timestamp: new Date().toISOString(),
    port: PORT
  });
});

// Endpoint de health check
app.get('/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

// Iniciar servidor
app.listen(PORT, () => {
  console.log(`🚀 Servidor webhook rodando na porta ${PORT}`);
  console.log(`📡 Webhook URL: http://localhost:${PORT}/webhook/mercadopago`);
});

module.exports = app;