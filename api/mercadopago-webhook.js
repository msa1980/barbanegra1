// Webhook V7 - Estrutura padrão do Vercel (ES Modules)
import { createClient } from '@supabase/supabase-js';

// Configuração do Supabase
const supabaseUrl = process.env.VITE_SUPABASE_URL || 'https://xgvgrmkvlibypfzgveab.supabase.co';
const supabaseKey = process.env.VITE_SUPABASE_PUBLISHABLE_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InhndmdybWt2bGlieXBmemd2ZWFiIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTY0MTkyNDUsImV4cCI6MjA3MTk5NTI0NX0.ZEj_FAbtL-QMmqixTpB8KC5zN70VSyXjhaiRux7VeBU';
const supabase = createClient(supabaseUrl, supabaseKey);

// Token do Mercado Pago
const MERCADOPAGO_ACCESS_TOKEN = process.env.VITE_MERCADOPAGO_ACCESS_TOKEN || process.env.REACT_APP_MERCADOPAGO_ACCESS_TOKEN;

// Função para verificar o status do pagamento no Mercado Pago
async function checkPaymentStatus(paymentId) {
  try {
    console.log(`[WEBHOOK] Verificando pagamento ${paymentId}`);
    console.log(`[WEBHOOK] Token disponível: ${MERCADOPAGO_ACCESS_TOKEN ? 'SIM' : 'NÃO'}`);
    console.log(`[WEBHOOK] Token length: ${MERCADOPAGO_ACCESS_TOKEN ? MERCADOPAGO_ACCESS_TOKEN.length : 0}`);
    
    if (!MERCADOPAGO_ACCESS_TOKEN) {
      console.error('[WEBHOOK] Token do Mercado Pago não encontrado!');
      console.error('[WEBHOOK] Variáveis de ambiente disponíveis:', {
        VITE_MERCADOPAGO_ACCESS_TOKEN: process.env.VITE_MERCADOPAGO_ACCESS_TOKEN ? 'DEFINIDA' : 'NÃO DEFINIDA',
        REACT_APP_MERCADOPAGO_ACCESS_TOKEN: process.env.REACT_APP_MERCADOPAGO_ACCESS_TOKEN ? 'DEFINIDA' : 'NÃO DEFINIDA'
      });
      return null;
    }
    
    // Verificar se é um ID de teste comum
    if (paymentId === '123456' || paymentId === 'test' || paymentId.toString().startsWith('test_')) {
      console.log(`[WEBHOOK] ID de teste detectado: ${paymentId}`);
      return {
        id: paymentId,
        status: 'test_payment',
        message: 'Este é um ID de teste. Configure o webhook no painel do Mercado Pago para receber IDs reais.'
      };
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
      console.error(`[WEBHOOK] Headers da requisição:`, {
        'Authorization': `Bearer ${MERCADOPAGO_ACCESS_TOKEN ? MERCADOPAGO_ACCESS_TOKEN.substring(0, 20) + '...' : 'NENHUM'}`,
        'Content-Type': 'application/json'
      });
      console.error(`[WEBHOOK] URL da requisição: https://api.mercadopago.com/v1/payments/${paymentId}`);
      
      // Se for erro 404, provavelmente é um ID inválido
      if (response.status === 404) {
        return {
          id: paymentId,
          status: 'not_found',
          message: `Pagamento ${paymentId} não encontrado. Verifique se o ID está correto.`
        };
      }
      
      // Se for erro 401, problema de autenticação
      if (response.status === 401) {
        return {
          id: paymentId,
          status: 'unauthorized',
          message: `Token de acesso inválido ou expirado. Verifique as configurações do Mercado Pago.`
        };
      }
      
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

// Função para extrair o nome do cliente dos dados do pagamento
function getCustomerName(paymentData) {
  // Tentar primeiro os dados principais do payer
  if (paymentData.payer?.first_name && paymentData.payer?.last_name) {
    return `${paymentData.payer.first_name} ${paymentData.payer.last_name}`;
  }
  
  // Se não houver, tentar os dados do additional_info
  if (paymentData.additional_info?.payer?.first_name && paymentData.additional_info?.payer?.last_name) {
    return `${paymentData.additional_info.payer.first_name} ${paymentData.additional_info.payer.last_name}`;
  }
  
  // Fallback para apenas first_name se disponível
  if (paymentData.payer?.first_name) {
    return paymentData.payer.first_name;
  }
  
  if (paymentData.additional_info?.payer?.first_name) {
    return paymentData.additional_info.payer.first_name;
  }
  
  // Último recurso
  return 'Cliente';
}

// Função para extrair o email do cliente dos dados do pagamento
function getCustomerEmail(paymentData) {
  // Tentar primeiro o email principal do payer
  if (paymentData.payer?.email && paymentData.payer.email !== 'XXXXXXXXXXX') {
    return paymentData.payer.email;
  }
  
  // Se não houver email válido, tentar buscar em outros lugares
  // Por enquanto, retornar um placeholder mais descritivo
  return 'email_nao_disponivel@mercadopago.com';
}

// Função para processar aprovação e atualizar linha anterior
async function processPaymentApprovalAndUpdatePrevious(userEmail, mercadopagoPaymentId) {
  try {
    console.log('🔄 [processPaymentApprovalAndUpdatePrevious] Processando aprovação para:', userEmail);
    
    // 1. Buscar todos os pagamentos do usuário ordenados por data de criação (mais recente primeiro)
    const { data: allPayments, error: fetchError } = await supabase
      .from('monthly_fee_payments')
      .select('*')
      .eq('customer_email', userEmail)
      .order('created_at', { ascending: false });

    if (fetchError) {
      console.error('❌ Erro ao buscar pagamentos:', fetchError);
      return { success: false, message: 'Erro ao buscar pagamentos' };
    }

    if (!allPayments || allPayments.length === 0) {
      console.log('❌ Nenhum pagamento encontrado para o usuário');
      return { success: false, message: 'Nenhum pagamento encontrado' };
    }

    console.log('📊 Pagamentos encontrados:', allPayments.length);
    
    // 2. Encontrar o pagamento que acabou de ser aprovado pelo Mercado Pago
    const approvedPayment = allPayments.find(p => p.mercadopago_payment_id === mercadopagoPaymentId);
    
    if (!approvedPayment) {
      console.log('❌ Pagamento aprovado não encontrado na base de dados');
      return { success: false, message: 'Pagamento aprovado não encontrado' };
    }

    console.log('✅ Pagamento aprovado encontrado:', approvedPayment.id);

    // 3. Encontrar a linha anterior (penúltima) que esteja pendente
    const pendingPayments = allPayments.filter(p => 
      p.status === 'pending' && 
      p.id !== approvedPayment.id &&
      new Date(p.created_at) < new Date(approvedPayment.created_at)
    );

    if (pendingPayments.length > 0) {
      // Pegar o mais recente dos pagamentos pendentes anteriores
      const previousPendingPayment = pendingPayments[0];
      
      console.log('🔄 Atualizando pagamento anterior para aprovado:', previousPendingPayment.id);
      
      // 4. Atualizar o pagamento anterior para aprovado
      const { error: updateError } = await supabase
        .from('monthly_fee_payments')
        .update({
          status: 'approved',
          payment_date: new Date().toISOString(),
          notes: `Aprovado automaticamente junto com pagamento ${mercadopagoPaymentId}`
        })
        .eq('id', previousPendingPayment.id);

      if (updateError) {
        console.error('❌ Erro ao atualizar pagamento anterior:', updateError);
        return { success: false, message: 'Erro ao atualizar pagamento anterior' };
      }

      console.log('✅ Pagamento anterior atualizado com sucesso');
      return { 
        success: true, 
        message: `Pagamento atual e anterior aprovados com sucesso` 
      };
    } else {
      console.log('ℹ️ Nenhum pagamento anterior pendente encontrado');
      return { 
        success: true, 
        message: 'Pagamento aprovado, nenhum pagamento anterior para atualizar' 
      };
    }

  } catch (error) {
    console.error('❌ [processPaymentApprovalAndUpdatePrevious] Erro:', error);
    return { success: false, message: `Erro no processamento: ${error.message}` };
  }
}

// Função para salvar pagamento aprovado no Supabase
async function saveApprovedPayment(paymentData) {
  try {
    console.log('[WEBHOOK] Salvando pagamento aprovado no Supabase');
    
    const customerEmail = getCustomerEmail(paymentData);
    
    // Primeiro, verificar se já existe um pagamento com este ID
    const { data: existingPayment } = await supabase
      .from('monthly_fee_payments')
      .select('*')
      .eq('mercadopago_payment_id', paymentData.id.toString())
      .single();

    if (existingPayment) {
      // Atualizar pagamento existente com dados completos
      const { data, error } = await supabase
        .from('monthly_fee_payments')
        .update({
          customer_name: getCustomerName(paymentData),
          customer_email: customerEmail,
          status: paymentData.status,
          mercadopago_collection_status: paymentData.status,
          payment_date: paymentData.date_approved || paymentData.date_created,
          updated_at: new Date().toISOString()
        })
        .eq('mercadopago_payment_id', paymentData.id.toString());

      if (error) {
        console.error('[WEBHOOK] Erro ao atualizar no Supabase:', error);
        return false;
      }
      console.log('[WEBHOOK] Pagamento atualizado com sucesso:', data);
      
      // Se o pagamento foi aprovado, processar lógica de aprovação da linha anterior
      if (paymentData.status === 'approved') {
        console.log('[WEBHOOK] Processando aprovação e atualizando linha anterior...');
        const result = await processPaymentApprovalAndUpdatePrevious(customerEmail, paymentData.id.toString());
        console.log('[WEBHOOK] Resultado do processamento:', result);
      }
      
    } else {
      // Verificar se existe um pagamento pendente com o mesmo external_reference
      // Primeiro, tentar buscar por external_reference no campo notes ou metadata
      const { data: pendingPayments } = await supabase
        .from('monthly_fee_payments')
        .select('*')
        .eq('customer_email', customerEmail)
        .in('status', ['pending', 'in_process'])
        .order('created_at', { ascending: false });

      // Encontrar o pagamento mais recente pendente do usuário
      const pendingPayment = pendingPayments && pendingPayments.length > 0 ? pendingPayments[0] : null;

      if (pendingPayment) {
        // Atualizar o pagamento pendente com os dados completos
        const { data, error } = await supabase
          .from('monthly_fee_payments')
          .update({
            customer_name: getCustomerName(paymentData),
            customer_email: customerEmail,
            status: paymentData.status,
            payment_method: paymentData.payment_method_id,
            mercadopago_payment_id: paymentData.id.toString(),
            mercadopago_collection_status: paymentData.status,
            payment_date: paymentData.date_approved || paymentData.date_created,
            notes: `Pagamento processado via webhook - External Reference: ${paymentData.external_reference}`,
            metadata: {
              ...pendingPayment.metadata,
              external_reference: paymentData.external_reference,
              webhook_processed_at: new Date().toISOString(),
              mercadopago_data: {
                payment_method_id: paymentData.payment_method_id,
                status_detail: paymentData.status_detail
              }
            },
            updated_at: new Date().toISOString()
          })
          .eq('id', pendingPayment.id);

        if (error) {
          console.error('[WEBHOOK] Erro ao atualizar pagamento pendente:', error);
          return false;
        }
        console.log('[WEBHOOK] Pagamento pendente atualizado com sucesso:', data);
        
        // Se o pagamento foi aprovado, processar lógica de aprovação da linha anterior
        if (paymentData.status === 'approved') {
          console.log('[WEBHOOK] Processando aprovação e atualizando linha anterior...');
          const result = await processPaymentApprovalAndUpdatePrevious(customerEmail, paymentData.id.toString());
          console.log('[WEBHOOK] Resultado do processamento:', result);
        }
        
      } else {
        console.log('[WEBHOOK] Nenhum pagamento pendente encontrado, criando novo pagamento');
        // Criar novo pagamento (caso não exista)
        const { data, error } = await supabase
          .from('monthly_fee_payments')
          .insert({
            customer_name: getCustomerName(paymentData),
            customer_email: customerEmail,
            customer_phone: paymentData.payer?.phone?.number || null,
            amount: paymentData.transaction_amount,
            currency: paymentData.currency_id,
            status: paymentData.status,
            payment_method: paymentData.payment_method_id,
            mercadopago_payment_id: paymentData.id.toString(),
            mercadopago_collection_status: paymentData.status,
          payment_date: paymentData.date_approved || paymentData.date_created,
          due_date: new Date().toISOString().split('T')[0], // Data atual como vencimento
          reference_month: new Date().toISOString().split('T')[0], // Mês atual como referência
          notes: `Pagamento processado via webhook - External Reference: ${paymentData.external_reference}`,
          metadata: {
            external_reference: paymentData.external_reference,
            webhook_processed_at: new Date().toISOString(),
            mercadopago_data: {
              payment_method_id: paymentData.payment_method_id,
              status_detail: paymentData.status_detail
            }
          },
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        });

      if (error) {
        console.error('[WEBHOOK] Erro ao inserir no Supabase:', error);
        return false;
      }
      console.log('[WEBHOOK] Novo pagamento criado com sucesso:', data);
      
      // Se o pagamento foi aprovado, processar lógica de aprovação da linha anterior
      if (paymentData.status === 'approved') {
        console.log('[WEBHOOK] Processando aprovação e atualizando linha anterior...');
        const result = await processPaymentApprovalAndUpdatePrevious(customerEmail, paymentData.id.toString());
        console.log('[WEBHOOK] Resultado do processamento:', result);
      }
       }
     }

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
        
        // Lidar com IDs de teste
        if (paymentData.status === 'test_payment') {
          console.log('[WEBHOOK] ID de teste recebido');
          return res.status(200).json({
            message: 'Test payment ID received',
            payment_id: paymentId,
            status: 'test_payment',
            info: paymentData.message,
            note: 'Configure o webhook no painel do Mercado Pago para receber notificações reais'
          });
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
        
        // Lidar com problemas de autenticação
        if (paymentData.status === 'unauthorized') {
          console.log('[WEBHOOK] Problema de autenticação com Mercado Pago');
          return res.status(401).json({
            message: 'Unauthorized access to Mercado Pago API',
            payment_id: paymentId,
            status: 'unauthorized',
            info: paymentData.message
          });
        }
        
        // Se o pagamento foi aprovado, salvar no banco
        if (paymentData.status === 'approved') {
          console.log('[WEBHOOK] Pagamento aprovado, salvando no banco');
          console.log('[WEBHOOK] Processando pagamento:', {
            paymentId,
            status: paymentData.status,
            email: getCustomerEmail(paymentData),
            amount: paymentData.transaction_amount,
            external_reference: paymentData.external_reference,
            payment_method: paymentData.payment_method_id
          });
          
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