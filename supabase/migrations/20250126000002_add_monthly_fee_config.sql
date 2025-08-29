-- =====================================================
-- MIGRAÇÃO: Configurações de Mensalidade
-- Adiciona tabela para gerenciar mensalidades do sistema
-- =====================================================

-- Criar tabela de configurações de mensalidade
CREATE TABLE IF NOT EXISTS monthly_fee_config (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    enabled BOOLEAN DEFAULT false,
    amount DECIMAL(10,2) DEFAULT 1.00,
    description TEXT DEFAULT 'Mensalidade do sistema de gerenciamento',
    due_day INTEGER DEFAULT 1 CHECK (due_day >= 1 AND due_day <= 31),
    grace_period INTEGER DEFAULT 5 CHECK (grace_period >= 0 AND grace_period <= 30),
    auto_renewal BOOLEAN DEFAULT true,
    mercadopago_token TEXT,
    mercadopago_test_mode BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Criar tabela de pagamentos de mensalidade
CREATE TABLE IF NOT EXISTS monthly_fee_payments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    customer_name VARCHAR(255) NOT NULL,
    customer_email VARCHAR(255) NOT NULL,
    customer_phone VARCHAR(20),
    amount DECIMAL(10,2) NOT NULL,
    currency VARCHAR(3) DEFAULT 'BRL',
    status VARCHAR(50) DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected', 'cancelled', 'refunded')),
    payment_method VARCHAR(50) DEFAULT 'mercadopago',
    mercadopago_payment_id TEXT,
    mercadopago_preference_id TEXT,
    mercadopago_collection_id TEXT,
    mercadopago_collection_status TEXT,
    payment_date TIMESTAMP WITH TIME ZONE,
    due_date DATE NOT NULL,
    reference_month DATE NOT NULL, -- Mês de referência da mensalidade (YYYY-MM-01)
    notes TEXT,
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Criar tabela de histórico de mensalidades
CREATE TABLE IF NOT EXISTS monthly_fee_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    customer_email VARCHAR(255) NOT NULL,
    action VARCHAR(50) NOT NULL CHECK (action IN ('payment_created', 'payment_approved', 'payment_rejected', 'payment_cancelled', 'config_updated')),
    description TEXT,
    amount DECIMAL(10,2),
    reference_month DATE,
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Função para atualizar updated_at automaticamente
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Triggers para atualizar updated_at
CREATE TRIGGER update_monthly_fee_config_updated_at 
    BEFORE UPDATE ON monthly_fee_config 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_monthly_fee_payments_updated_at 
    BEFORE UPDATE ON monthly_fee_payments 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Inserir configuração inicial
INSERT INTO monthly_fee_config (
    enabled, 
    amount, 
    description, 
    due_day, 
    grace_period, 
    auto_renewal,
    mercadopago_test_mode
) VALUES (
    false,
    1.00,
    'Mensalidade do sistema de gerenciamento de salão',
    1,
    5,
    true,
    true
) ON CONFLICT DO NOTHING;

-- Habilitar RLS (Row Level Security)
ALTER TABLE monthly_fee_config ENABLE ROW LEVEL SECURITY;
ALTER TABLE monthly_fee_payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE monthly_fee_history ENABLE ROW LEVEL SECURITY;

-- Políticas RLS para acesso público (ajuste conforme necessário)
CREATE POLICY "Allow public access" ON monthly_fee_config FOR ALL USING (true);
CREATE POLICY "Allow public access" ON monthly_fee_payments FOR ALL USING (true);
CREATE POLICY "Allow public access" ON monthly_fee_history FOR ALL USING (true);

-- Índices para performance
CREATE INDEX idx_monthly_fee_payments_customer_email ON monthly_fee_payments(customer_email);
CREATE INDEX idx_monthly_fee_payments_status ON monthly_fee_payments(status);
CREATE INDEX idx_monthly_fee_payments_due_date ON monthly_fee_payments(due_date);
CREATE INDEX idx_monthly_fee_payments_reference_month ON monthly_fee_payments(reference_month);
CREATE INDEX idx_monthly_fee_payments_mercadopago_payment_id ON monthly_fee_payments(mercadopago_payment_id);
CREATE INDEX idx_monthly_fee_history_customer_email ON monthly_fee_history(customer_email);
CREATE INDEX idx_monthly_fee_history_action ON monthly_fee_history(action);
CREATE INDEX idx_monthly_fee_history_reference_month ON monthly_fee_history(reference_month);

-- Comentários nas tabelas
COMMENT ON TABLE monthly_fee_config IS 'Configurações globais da mensalidade do sistema';
COMMENT ON TABLE monthly_fee_payments IS 'Registro de pagamentos de mensalidade';
COMMENT ON TABLE monthly_fee_history IS 'Histórico de ações relacionadas à mensalidade';

-- Comentários nas colunas principais
COMMENT ON COLUMN monthly_fee_config.enabled IS 'Se a cobrança de mensalidade está ativa';
COMMENT ON COLUMN monthly_fee_config.amount IS 'Valor da mensalidade em reais';
COMMENT ON COLUMN monthly_fee_config.due_day IS 'Dia do mês para vencimento (1-31)';
COMMENT ON COLUMN monthly_fee_config.grace_period IS 'Período de carência em dias após vencimento';
COMMENT ON COLUMN monthly_fee_payments.reference_month IS 'Mês de referência da mensalidade no formato YYYY-MM-01';
COMMENT ON COLUMN monthly_fee_payments.mercadopago_payment_id IS 'ID do pagamento no Mercado Pago';
COMMENT ON COLUMN monthly_fee_payments.mercadopago_preference_id IS 'ID da preferência no Mercado Pago';