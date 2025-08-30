// API para gerenciar pagamentos de mensalidade do Mercado Pago

import { supabase } from '@/integrations/supabase/client';
import { checkMercadoPagoPaymentStatus, MercadoPagoPaymentResponse } from './mercadopago';

// Interface para configurações de mensalidade
export interface MonthlyFeeConfig {
  id?: string;
  enabled: boolean;
  amount: number;
  description: string;
  due_day: number;
  grace_period: number;
  auto_renewal: boolean;
  mercadopago_token?: string;
  mercadopago_test_mode: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface MonthlyFeePayment {
  id?: string;
  customer_name: string;
  customer_email: string;
  customer_phone?: string;
  amount: number;
  currency: string;
  status: 'pending' | 'approved' | 'rejected' | 'cancelled' | 'refunded';
  payment_method: string;
  mercadopago_payment_id?: string;
  mercadopago_preference_id?: string;
  mercadopago_collection_status?: string;
  payment_date?: string;
  due_date: string;
  reference_month: string;
  notes?: string;
  metadata?: Record<string, any>;
  created_at?: string;
  updated_at?: string;
}

// Registrar um novo pagamento de mensalidade
export async function createMonthlyFeePayment(paymentData: {
  customerName: string;
  customerEmail: string;
  customerPhone?: string;
  amount: number;
  mercadopagoPreferenceId?: string;
  referenceMonth?: string;
}): Promise<MonthlyFeePayment> {
  try {
    const currentDate = new Date();
    const referenceMonth = paymentData.referenceMonth || 
      `${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, '0')}-01`;
    
    const dueDate = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1);
    
    const payment: Partial<MonthlyFeePayment> = {
      customer_name: paymentData.customerName,
      customer_email: paymentData.customerEmail,
      customer_phone: paymentData.customerPhone,
      amount: paymentData.amount,
      currency: 'BRL',
      status: 'pending',
      payment_method: 'mercadopago',
      mercadopago_preference_id: paymentData.mercadopagoPreferenceId,
      due_date: dueDate.toISOString().split('T')[0],
      reference_month: referenceMonth,
      metadata: {
        created_from: 'login_payment_button',
        user_agent: navigator.userAgent
      }
    };

    const { data, error } = await supabase
      .from('monthly_fee_payments')
      .insert(payment)
      .select()
      .single();

    if (error) {
      throw new Error(`Erro ao criar pagamento: ${error.message}`);
    }

    // Registrar no histórico
    await addMonthlyFeeHistory({
      customerEmail: paymentData.customerEmail,
      action: 'payment_created',
      description: 'Pagamento de mensalidade criado via tela de login',
      amount: paymentData.amount,
      referenceMonth: referenceMonth
    });

    return data;
  } catch (error: any) {
    console.error('Erro ao criar pagamento de mensalidade:', error);
    throw error;
  }
}

// Atualizar status do pagamento após confirmação do Mercado Pago
export async function updateMonthlyFeePaymentStatus(
  paymentId: string,
  mercadopagoPaymentId: string
): Promise<MonthlyFeePayment> {
  try {
    // Verificar status no Mercado Pago
    const mpPayment = await checkMercadoPagoPaymentStatus(mercadopagoPaymentId);
    
    const updateData: Partial<MonthlyFeePayment> = {
      mercadopago_payment_id: mercadopagoPaymentId,
      status: mapMercadoPagoStatus(mpPayment.status),
      mercadopago_collection_status: mpPayment.status,
      payment_date: mpPayment.date_approved || mpPayment.date_created,
      metadata: {
        mercadopago_response: {
          status: mpPayment.status,
          status_detail: mpPayment.status_detail,
          payment_method_id: mpPayment.payment_method_id,
          payment_type_id: mpPayment.payment_type_id
        }
      }
    };

    const { data, error } = await supabase
      .from('monthly_fee_payments')
      .update(updateData)
      .eq('id', paymentId)
      .select()
      .single();

    if (error) {
      throw new Error(`Erro ao atualizar pagamento: ${error.message}`);
    }

    // Registrar no histórico
    await addMonthlyFeeHistory({
      customerEmail: data.customer_email,
      action: mpPayment.status === 'approved' ? 'payment_approved' : 'payment_rejected',
      description: `Pagamento ${mpPayment.status} no Mercado Pago`,
      amount: data.amount,
      referenceMonth: data.reference_month
    });

    return data;
  } catch (error: any) {
    console.error('Erro ao atualizar status do pagamento:', error);
    throw error;
  }
}

// Buscar a data do último pagamento aprovado
export async function getLastApprovedPaymentDate(userEmail: string): Promise<string | null> {
  try {
    const { data: payments, error } = await supabase
      .from('monthly_fee_payments')
      .select('payment_date')
      .eq('customer_email', userEmail)
      .eq('status', 'approved')
      .order('payment_date', { ascending: false })
      .limit(1);

    if (error || !payments || payments.length === 0) {
      return null;
    }

    return payments[0].payment_date;
  } catch (error) {
    console.error('Erro ao buscar última data de pagamento:', error);
    return null;
  }
}

// Verificar se o usuário tem pagamento válido
export async function checkUserMonthlyFeeStatus(userEmail: string): Promise<{
  hasValidPayment: boolean;
  latestPayment?: MonthlyFeePayment;
  expiresAt?: string;
}> {
  try {
    console.log('🔍 [checkUserMonthlyFeeStatus] Verificando pagamentos para email:', userEmail);
    const { data: payments, error } = await supabase
      .from('monthly_fee_payments')
      .select('*')
      .eq('customer_email', userEmail)
      .eq('status', 'approved')
      .order('payment_date', { ascending: false })
      .limit(1);

    console.log('📊 [checkUserMonthlyFeeStatus] Resultado da consulta:', { payments, error });

    if (error) {
      console.error('❌ [checkUserMonthlyFeeStatus] Erro ao verificar pagamentos:', error);
      return { hasValidPayment: false };
    }

    if (!payments || payments.length === 0) {
      console.log('❌ [checkUserMonthlyFeeStatus] Nenhum pagamento aprovado encontrado');
      return { hasValidPayment: false };
    }

    const latestPayment = payments[0];
    console.log('💰 [checkUserMonthlyFeeStatus] Último pagamento encontrado:', latestPayment);
    
    // Usar due_date como data de expiração
    const expiresAt = new Date(latestPayment.due_date);
    const now = new Date();
    
    console.log('📅 Comparação de datas:', {
      expiresAt: expiresAt.toISOString(),
      now: now.toISOString(),
      expiresAtTime: expiresAt.getTime(),
      nowTime: now.getTime(),
      difference: expiresAt.getTime() - now.getTime()
    });

    console.log('📅 [checkUserMonthlyFeeStatus] Datas:', {
      paymentDate: new Date(latestPayment.payment_date).toISOString(),
      expiresAt: expiresAt.toISOString(),
      now: now.toISOString()
    });

    const isValid = expiresAt > now;
    console.log('✅ [checkUserMonthlyFeeStatus] Pagamento válido?', isValid);

    return {
      hasValidPayment: isValid,
      latestPayment: isValid ? latestPayment : undefined,
      expiresAt: expiresAt.toISOString()
    };
  } catch (error: any) {
    console.error('❌ [checkUserMonthlyFeeStatus] Erro ao verificar status de mensalidade:', error);
    return { hasValidPayment: false };
  }
}

// Adicionar entrada no histórico
export async function addMonthlyFeeHistory(historyData: {
  customerEmail: string;
  action: 'payment_created' | 'payment_approved' | 'payment_rejected' | 'payment_cancelled' | 'config_updated';
  description: string;
  amount?: number;
  referenceMonth?: string;
}): Promise<void> {
  try {
    const { error } = await supabase
      .from('monthly_fee_history')
      .insert({
        customer_email: historyData.customerEmail,
        action: historyData.action,
        description: historyData.description,
        amount: historyData.amount,
        reference_month: historyData.referenceMonth,
        metadata: {
          timestamp: new Date().toISOString(),
          source: 'monthly_fee_api'
        }
      });

    if (error) {
      console.error('Erro ao adicionar histórico:', error);
    }
  } catch (error: any) {
    console.error('Erro ao adicionar histórico:', error);
  }
}

// Carregar configurações de mensalidade
export async function getMonthlyFeeConfig(): Promise<MonthlyFeeConfig | null> {
  try {
    const { data, error } = await supabase
      .from('monthly_fee_config')
      .select('*')
      .limit(1)
      .single();

    if (error) {
      if (error.code === 'PGRST116') {
        // Nenhuma configuração encontrada, retornar configuração padrão
        return null;
      }
      throw error;
    }

    return {
      id: data.id,
      enabled: data.enabled,
      amount: parseFloat(data.amount),
      description: data.description,
      due_day: data.due_day,
      grace_period: data.grace_period,
      auto_renewal: data.auto_renewal,
      mercadopago_token: data.mercadopago_token,
      mercadopago_test_mode: data.mercadopago_test_mode,
      created_at: data.created_at,
      updated_at: data.updated_at
    };
  } catch (error: any) {
    console.error('Erro ao carregar configurações de mensalidade:', error);
    return null;
  }
}

// Salvar ou atualizar configurações de mensalidade
export async function saveMonthlyFeeConfig(config: Omit<MonthlyFeeConfig, 'id' | 'created_at' | 'updated_at'>): Promise<MonthlyFeeConfig> {
  try {
    // Verificar se já existe uma configuração
    const existingConfig = await getMonthlyFeeConfig();
    
    const configData = {
      enabled: config.enabled,
      amount: config.amount,
      description: config.description,
      due_day: config.due_day,
      grace_period: config.grace_period,
      auto_renewal: config.auto_renewal,
      mercadopago_token: config.mercadopago_token,
      mercadopago_test_mode: config.mercadopago_test_mode
    };

    let result;
    
    if (existingConfig?.id) {
      // Atualizar configuração existente
      const { data, error } = await supabase
        .from('monthly_fee_config')
        .update(configData)
        .eq('id', existingConfig.id)
        .select()
        .single();
        
      if (error) {
        throw error;
      }
      result = data;
    } else {
      // Criar nova configuração
      const { data, error } = await supabase
        .from('monthly_fee_config')
        .insert(configData)
        .select()
        .single();
        
      if (error) {
        throw error;
      }
      result = data;
    }

    // Registrar no histórico
    await addMonthlyFeeHistory({
      customerEmail: 'admin@system',
      action: 'config_updated',
      description: `Configurações de mensalidade ${existingConfig?.id ? 'atualizadas' : 'criadas'}`,
      amount: config.amount
    });

    return {
      id: result.id,
      enabled: result.enabled,
      amount: parseFloat(result.amount),
      description: result.description,
      due_day: result.due_day,
      grace_period: result.grace_period,
      auto_renewal: result.auto_renewal,
      mercadopago_token: result.mercadopago_token,
      mercadopago_test_mode: result.mercadopago_test_mode,
      created_at: result.created_at,
      updated_at: result.updated_at
    };
  } catch (error: any) {
    console.error('Erro ao salvar configurações de mensalidade:', error);
    throw new Error(`Erro ao salvar configurações: ${error.message}`);
  }
}

// Mapear status do Mercado Pago para nosso sistema
function mapMercadoPagoStatus(mpStatus: string): 'pending' | 'approved' | 'rejected' | 'cancelled' | 'refunded' {
  switch (mpStatus) {
    case 'approved':
      return 'approved';
    case 'rejected':
    case 'cancelled':
      return 'rejected';
    case 'refunded':
      return 'refunded';
    case 'cancelled':
      return 'cancelled';
    default:
      return 'pending';
  }
}

// Salvar pagamento aprovado do Mercado Pago
export async function saveApprovedMercadoPagoPayment(paymentData: {
  user_id: string;
  user_email: string;
  amount: number;
  payment_method: string;
  status: string;
  transaction_id: string;
  payment_date: string;
  expires_at: string;
}): Promise<{ success: boolean; error?: string }> {
  try {
    console.log('🔄 Iniciando salvamento do pagamento aprovado:', paymentData);
    
    // Primeiro, verificar se já existe um pagamento pendente para este transaction_id
    const { data: existingPayment, error: searchError } = await supabase
      .from('monthly_fee_payments')
      .select('*')
      .eq('mercadopago_payment_id', paymentData.transaction_id)
      .single();
    
    if (searchError && searchError.code !== 'PGRST116') {
      console.error('❌ Erro ao buscar pagamento existente:', searchError);
    }
    
    const currentDate = new Date();
    const referenceMonth = `${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, '0')}-01`;
    
    const paymentDataToSave = {
      customer_name: 'Usuário Admin',
      customer_email: paymentData.user_email,
      amount: paymentData.amount,
      currency: 'BRL',
      status: 'approved',
      payment_method: paymentData.payment_method,
      mercadopago_payment_id: paymentData.transaction_id,
      payment_date: paymentData.payment_date,
      due_date: paymentData.expires_at.split('T')[0],
      reference_month: referenceMonth,
      metadata: {
        processed_at: new Date().toISOString(),
        source: 'mercadopago_return',
        updated_from_pending: !!existingPayment
      }
    };
    
    console.log('📝 Dados para salvamento:', paymentDataToSave);
    
    let paymentRecord;
    
    if (existingPayment) {
      // Atualizar pagamento existente de pending para approved
      console.log('🔄 Atualizando pagamento existente de pending para approved:', existingPayment.id);
      
      const { data: updatedPayment, error: updateError } = await supabase
        .from('monthly_fee_payments')
        .update({
          status: 'approved',
          payment_date: paymentData.payment_date,
          due_date: paymentData.expires_at.split('T')[0],
          metadata: {
            ...existingPayment.metadata,
            processed_at: new Date().toISOString(),
            source: 'mercadopago_return',
            updated_from_pending: true,
            original_status: existingPayment.status
          }
        })
        .eq('id', existingPayment.id)
        .select()
        .single();
      
      if (updateError) {
        console.error('❌ Erro ao atualizar pagamento existente:', updateError);
        return { success: false, error: updateError.message };
      }
      
      paymentRecord = updatedPayment;
      console.log('✅ Pagamento existente atualizado para approved:', paymentRecord);
    } else {
      // Criar novo pagamento
      console.log('➕ Criando novo pagamento aprovado');
      
      const { data: newPayment, error: insertError } = await supabase
        .from('monthly_fee_payments')
        .insert(paymentDataToSave)
        .select()
        .single();

      if (insertError) {
        console.error('❌ Erro ao criar novo pagamento:', insertError);
        return { success: false, error: insertError.message };
      }
      
      paymentRecord = newPayment;
      console.log('✅ Novo pagamento criado:', paymentRecord);
    }

    // Adicionar ao histórico
    try {
      await addMonthlyFeeHistory({
        customerEmail: paymentData.user_email,
        action: 'payment_approved',
        description: `Pagamento aprovado via Mercado Pago - ID: ${paymentData.transaction_id}`,
        amount: paymentData.amount,
        referenceMonth: referenceMonth
      });
      console.log('✅ Histórico adicionado com sucesso');
    } catch (historyError) {
      console.error('⚠️ Erro ao adicionar histórico (não crítico):', historyError);
    }

    console.log('🎉 Pagamento salvo com sucesso completo:', paymentRecord);
    return { success: true };
  } catch (error: any) {
    console.error('❌ Erro geral ao salvar pagamento aprovado:', error);
    return { success: false, error: error.message || 'Erro desconhecido' };
  }
}

// Marcar pagamento como concluído (para compatibilidade com sistema existente)
export async function markMonthlyFeePaymentAsCompleted(
  mercadopagoPaymentId: string,
  userEmail: string
): Promise<{ success: boolean }> {
  try {
    // Simular dados de pagamento aprovado para localStorage (compatibilidade)
    const paymentData = {
      id: mercadopagoPaymentId,
      userId: userEmail,
      amount: 100, // R$ 1,00 em centavos
      status: 'completed',
      paymentDate: new Date().toISOString(),
      expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
      provider: 'mercadopago'
    };
    
    // Salvar no localStorage para compatibilidade com sistema existente
    localStorage.setItem(`payment_${userEmail}`, JSON.stringify(paymentData));
    
    return { success: true };
  } catch (error: any) {
    console.error('Erro ao marcar pagamento como concluído:', error);
    return { success: false };
  }
}