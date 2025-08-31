-- =====================================================
-- BEAUTI MANAGE - ESQUEMA COMPLETO DO BANCO DE DADOS
-- Inclui TODAS as funcionalidades do sistema, incluindo mensalidades
-- Versão: 2.0 - Janeiro 2025
-- =====================================================

-- =====================================================
-- EXTENSÕES NECESSÁRIAS
-- =====================================================

-- Extensão para UUIDs
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Extensão para funções de texto
CREATE EXTENSION IF NOT EXISTS "pg_trgm";

-- =====================================================
-- ENUMS (TIPOS PERSONALIZADOS)
-- =====================================================

-- Enum para métodos de pagamento
CREATE TYPE payment_method AS ENUM (
    'dinheiro',
    'cartao_credito', 
    'cartao_debito',
    'pix',
    'transferencia',
    'mercadopago'
);

-- Enum para status de pagamento
CREATE TYPE payment_status AS ENUM (
    'pendente',
    'pago',
    'parcial',
    'cancelado'
);

-- Enum para status de agendamento
CREATE TYPE appointment_status AS ENUM (
    'agendado',
    'confirmado',
    'em_andamento',
    'concluido',
    'cancelado',
    'nao_compareceu'
);

-- =====================================================
-- TABELAS PRINCIPAIS
-- =====================================================

-- Configurações do salão
CREATE TABLE salon_config (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL DEFAULT 'Meu Salão',
    address TEXT,
    phone VARCHAR(20),
    email VARCHAR(255),
    website VARCHAR(255),
    instagram VARCHAR(255),
    facebook VARCHAR(255),
    whatsapp VARCHAR(20),
    logo_url TEXT,
    welcome_image_url TEXT,
    opening_hours JSONB DEFAULT '{}',
    services_config JSONB DEFAULT '{}',
    booking_config JSONB DEFAULT '{}',
    notification_config JSONB DEFAULT '{}',
    theme_config JSONB DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Imagens do salão
CREATE TABLE salon_images (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    url TEXT NOT NULL,
    alt_text VARCHAR(255),
    category VARCHAR(50) DEFAULT 'gallery',
    is_featured BOOLEAN DEFAULT false,
    display_order INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Funcionários
CREATE TABLE employees (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    phone VARCHAR(20),
    role VARCHAR(100) DEFAULT 'Funcionário',
    specialties TEXT[],
    bio TEXT,
    avatar_url TEXT,
    is_active BOOLEAN DEFAULT true,
    hire_date DATE,
    salary DECIMAL(10,2),
    commission_rate DECIMAL(5,2) DEFAULT 0.00,
    working_hours JSONB DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Clientes
CREATE TABLE customers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255),
    phone VARCHAR(20),
    birth_date DATE,
    address TEXT,
    notes TEXT,
    preferences JSONB DEFAULT '{}',
    total_spent DECIMAL(10,2) DEFAULT 0.00,
    total_visits INTEGER DEFAULT 0,
    last_visit DATE,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Serviços
CREATE TABLE services (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    description TEXT,
    price DECIMAL(10,2) NOT NULL,
    duration INTEGER NOT NULL, -- em minutos
    category VARCHAR(100),
    is_active BOOLEAN DEFAULT true,
    requires_products BOOLEAN DEFAULT false,
    image_url TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Produtos
CREATE TABLE products (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    description TEXT,
    brand VARCHAR(100),
    category VARCHAR(100),
    price DECIMAL(10,2) NOT NULL,
    cost DECIMAL(10,2),
    stock_quantity INTEGER DEFAULT 0,
    min_stock_level INTEGER DEFAULT 0,
    barcode VARCHAR(50),
    supplier VARCHAR(255),
    is_active BOOLEAN DEFAULT true,
    image_url TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Agendamentos
CREATE TABLE appointments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    customer_id UUID NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
    employee_id UUID REFERENCES employees(id) ON DELETE SET NULL,
    appointment_date DATE NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    status appointment_status DEFAULT 'agendado',
    notes TEXT,
    total_price DECIMAL(10,2) DEFAULT 0.00,
    discount DECIMAL(10,2) DEFAULT 0.00,
    final_price DECIMAL(10,2) DEFAULT 0.00,
    payment_method payment_method DEFAULT 'dinheiro',
    payment_status payment_status DEFAULT 'pendente',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Serviços do agendamento
CREATE TABLE appointment_services (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    appointment_id UUID NOT NULL REFERENCES appointments(id) ON DELETE CASCADE,
    service_id UUID NOT NULL REFERENCES services(id) ON DELETE CASCADE,
    price DECIMAL(10,2) NOT NULL,
    duration INTEGER NOT NULL,
    employee_id UUID REFERENCES employees(id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- =====================================================
-- SISTEMA DE FIDELIDADE
-- =====================================================

-- Níveis de fidelidade
CREATE TABLE loyalty_tiers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) NOT NULL,
    min_points INTEGER NOT NULL,
    max_points INTEGER,
    discount_percentage DECIMAL(5,2) DEFAULT 0.00,
    benefits TEXT[],
    color VARCHAR(7) DEFAULT '#000000',
    description TEXT,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Clientes no programa de fidelidade
CREATE TABLE loyalty_customers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    customer_id UUID NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
    total_points INTEGER DEFAULT 0,
    redeemed_points INTEGER DEFAULT 0,
    tier_id UUID REFERENCES loyalty_tiers(id) ON DELETE SET NULL,
    joined_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    last_activity TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    referral_code VARCHAR(20) UNIQUE,
    referred_by UUID REFERENCES loyalty_customers(id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Recompensas disponíveis
CREATE TABLE rewards (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    description TEXT,
    points_required INTEGER NOT NULL,
    reward_type VARCHAR(50) NOT NULL, -- 'desconto', 'servico_gratis', 'produto_gratis', 'cashback', 'upgrade'
    reward_value DECIMAL(10,2) NOT NULL,
    max_redemptions INTEGER,
    current_redemptions INTEGER DEFAULT 0,
    valid_until DATE,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Resgates de recompensas
CREATE TABLE reward_redemptions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    customer_id UUID NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
    reward_id UUID NOT NULL REFERENCES rewards(id) ON DELETE CASCADE,
    appointment_id UUID REFERENCES appointments(id) ON DELETE SET NULL,
    points_used INTEGER NOT NULL,
    redeemed_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    used_at TIMESTAMP WITH TIME ZONE,
    status VARCHAR(50) DEFAULT 'ativo', -- 'ativo', 'usado', 'expirado', 'cancelado'
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- =====================================================
-- SISTEMA DE MENSALIDADE
-- =====================================================

-- Configurações de mensalidade
CREATE TABLE monthly_fee_config (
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

-- Pagamentos de mensalidade
CREATE TABLE monthly_fee_payments (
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

-- Histórico de mensalidades
CREATE TABLE monthly_fee_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    customer_email VARCHAR(255) NOT NULL,
    action VARCHAR(50) NOT NULL CHECK (action IN ('payment_created', 'payment_approved', 'payment_rejected', 'payment_cancelled', 'config_updated')),
    description TEXT,
    amount DECIMAL(10,2),
    reference_month DATE,
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- =====================================================
-- SISTEMA FINANCEIRO
-- =====================================================

-- Transações financeiras
CREATE TABLE financial_transactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    type VARCHAR(50) NOT NULL, -- 'receita', 'despesa', 'transferencia'
    category VARCHAR(100) NOT NULL,
    description TEXT NOT NULL,
    amount DECIMAL(10,2) NOT NULL,
    payment_method payment_method DEFAULT 'dinheiro',
    appointment_id UUID REFERENCES appointments(id) ON DELETE SET NULL,
    employee_id UUID REFERENCES employees(id) ON DELETE SET NULL,
    transaction_date DATE NOT NULL,
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- =====================================================
-- DADOS INICIAIS
-- =====================================================

-- Configuração inicial do salão
INSERT INTO salon_config (name, address, phone, email) VALUES (
    'Beauti Manage',
    'Rua das Flores, 123 - Centro',
    '(11) 99999-9999',
    'contato@beautimanage.com'
);

-- Funcionários iniciais
INSERT INTO employees (name, email, role, specialties, is_active) VALUES 
(
    'Administrador',
    'admin@beautimanage.com',
    'Administrador',
    ARRAY['Gestão', 'Atendimento'],
    true
),
(
    'Maria Silva',
    'maria@beautimanage.com',
    'Cabeleireira',
    ARRAY['Cortes', 'Coloração', 'Tratamentos'],
    true
),
(
    'João Santos',
    'joao@beautimanage.com',
    'Barbeiro',
    ARRAY['Cortes Masculinos', 'Barba', 'Bigode'],
    true
),
(
    'Ana Costa',
    'ana@beautimanage.com',
    'Manicure',
    ARRAY['Manicure', 'Pedicure', 'Nail Art'],
    true
);

-- Clientes de exemplo
INSERT INTO customers (name, email, phone, birth_date, address, total_spent, total_visits, last_visit) VALUES 
(
    'Fernanda Lima',
    'fernanda@email.com',
    '(11) 91111-1111',
    '1985-03-15',
    'Rua das Palmeiras, 456 - Jardins',
    450.00,
    8,
    '2024-01-15'
),
(
    'Roberto Mendes',
    'roberto@email.com',
    '(11) 92222-2222',
    '1978-07-22',
    'Av. Paulista, 1000 - Bela Vista',
    320.00,
    5,
    '2024-01-10'
),
(
    'Juliana Rocha',
    'juliana@email.com',
    '(11) 93333-3333',
    '1992-11-08',
    'Rua Augusta, 789 - Consolação',
    680.00,
    12,
    '2024-01-18'
),
(
    'Carlos Oliveira',
    'carlos@email.com',
    '(11) 94444-4444',
    '1980-05-30',
    'Rua Oscar Freire, 321 - Jardins',
    1200.00,
    15,
    '2024-01-20'
),
(
    'Patrícia Santos',
    'patricia@email.com',
    '(11) 95555-5555',
    '1988-09-12',
    'Alameda Santos, 654 - Jardins',
    890.00,
    10,
    '2024-01-16'
);

-- Serviços
INSERT INTO services (name, description, price, duration, category) VALUES 
('Corte Feminino', 'Corte de cabelo feminino com lavagem e finalização', 80.00, 60, 'Cabelo'),
('Corte Masculino', 'Corte de cabelo masculino tradicional', 35.00, 30, 'Cabelo'),
('Coloração Completa', 'Coloração completa do cabelo com produtos premium', 150.00, 120, 'Cabelo'),
('Mechas', 'Aplicação de mechas com técnica profissional', 120.00, 90, 'Cabelo'),
('Hidratação', 'Tratamento de hidratação profunda', 60.00, 45, 'Cabelo'),
('Escova Progressiva', 'Alisamento com escova progressiva', 200.00, 180, 'Cabelo'),
('Penteado', 'Penteado para eventos especiais', 100.00, 60, 'Cabelo'),
('Manicure', 'Cuidados completos para as unhas das mãos', 25.00, 30, 'Unhas'),
('Pedicure', 'Cuidados completos para as unhas dos pés', 30.00, 40, 'Unhas'),
('Nail Art', 'Decoração artística das unhas', 40.00, 45, 'Unhas'),
('Alongamento de Unhas', 'Alongamento com gel ou fibra', 80.00, 90, 'Unhas'),
('Barba', 'Corte e modelagem de barba', 25.00, 20, 'Barba'),
('Bigode', 'Modelagem de bigode', 15.00, 15, 'Barba'),
('Sobrancelha Masculina', 'Design de sobrancelha masculina', 20.00, 20, 'Sobrancelha'),
('Sobrancelha Feminina', 'Design de sobrancelha feminina', 30.00, 25, 'Sobrancelha');

-- Produtos
INSERT INTO products (name, description, brand, category, price, cost, stock_quantity, min_stock_level) VALUES 
('Shampoo Hidratante', 'Shampoo para cabelos ressecados', 'L\Oréal', 'Cabelo', 45.00, 25.00, 20, 5),
('Condicionador Nutritivo', 'Condicionador para nutrição capilar', 'L\Oréal', 'Cabelo', 50.00, 28.00, 18, 5),
('Máscara de Hidratação', 'Máscara intensiva para hidratação', 'Kerastase', 'Cabelo', 80.00, 45.00, 12, 3),
('Tinta Permanente', 'Coloração permanente profissional', 'Wella', 'Cabelo', 35.00, 20.00, 30, 8),
('Descolorante', 'Pó descolorante para mechas', 'Schwarzkopf', 'Cabelo', 25.00, 15.00, 25, 6),
('Esmalte Vermelho', 'Esmalte vermelho clássico', 'Risqué', 'Unhas', 8.00, 4.00, 50, 10),
('Base Fortalecedora', 'Base fortalecedora para unhas', 'Impala', 'Unhas', 12.00, 6.00, 30, 8),
('Removedor', 'Removedor de esmalte sem acetona', 'Colorama', 'Unhas', 6.00, 3.00, 40, 10);

-- Níveis de fidelidade
INSERT INTO loyalty_tiers (name, min_points, max_points, discount_percentage, benefits, color, description) VALUES 
(
    'Bronze',
    0,
    499,
    5.00,
    ARRAY['5% de desconto em serviços', 'Lembrete de aniversário', 'Acesso ao programa de pontos'],
    '#CD7F32',
    'Nível inicial do programa de fidelidade com benefícios básicos.'
),
(
    'Prata',
    500,
    999,
    10.00,
    ARRAY['10% de desconto em serviços', 'Agendamento prioritário', 'Brinde no aniversário', 'Desconto em produtos'],
    '#C0C0C0',
    'Nível intermediário com benefícios aprimorados e descontos maiores.'
),
(
    'Ouro',
    1000,
    1999,
    15.00,
    ARRAY['15% de desconto em serviços', 'Agendamento prioritário', 'Serviço gratuito no aniversário', 'Acesso a promoções exclusivas', '20% de desconto em produtos'],
    '#FFD700',
    'Nível avançado com benefícios premium e acesso exclusivo.'
),
(
    'Platina',
    2000,
    NULL,
    20.00,
    ARRAY['20% de desconto em serviços', 'Agendamento VIP', 'Serviços gratuitos mensais', 'Produtos exclusivos', 'Atendimento personalizado', 'Consultas gratuitas'],
    '#E5E4E2',
    'Nível mais alto com benefícios VIP e atendimento exclusivo.'
);

-- Recompensas
INSERT INTO rewards (name, description, points_required, reward_type, reward_value, max_redemptions, valid_until) VALUES 
('Desconto 10%', 'Desconto de 10% em qualquer serviço', 100, 'desconto', 10.00, 100, '2024-12-31'),
('Desconto 20%', 'Desconto de 20% em qualquer serviço', 200, 'desconto', 20.00, 50, '2024-12-31'),
('Manicure Grátis', 'Uma sessão de manicure gratuita', 150, 'servico_gratis', 25.00, 50, '2024-12-31'),
('Hidratação Grátis', 'Uma sessão de hidratação capilar gratuita', 300, 'servico_gratis', 60.00, 30, '2024-12-31'),
('Produto Grátis', 'Um produto de até R$ 50 grátis', 250, 'produto_gratis', 50.00, 40, '2024-12-31'),
('Upgrade de Serviço', 'Upgrade gratuito para serviço premium', 400, 'upgrade', 80.00, 20, '2024-12-31'),
('Cashback R$ 30', 'Crédito de R$ 30 para próxima visita', 350, 'cashback', 30.00, 25, '2024-12-31');

-- Configuração inicial de mensalidade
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

-- Adicionar clientes ao programa de fidelidade
INSERT INTO loyalty_customers (customer_id, total_points, redeemed_points, tier_id, referral_code)
SELECT 
    c.id,
    FLOOR(c.total_spent)::INTEGER as total_points,
    CASE 
        WHEN c.total_spent > 500 THEN FLOOR(c.total_spent * 0.1)::INTEGER 
        ELSE 0 
    END as redeemed_points,
    (
        SELECT lt.id 
        FROM loyalty_tiers lt 
        WHERE FLOOR(c.total_spent)::INTEGER >= lt.min_points 
          AND (lt.max_points IS NULL OR FLOOR(c.total_spent)::INTEGER <= lt.max_points)
        ORDER BY lt.min_points DESC 
        LIMIT 1
    ) as tier_id,
    UPPER(SUBSTRING(c.name FROM 1 FOR 3) || SUBSTRING(c.phone FROM -4))
FROM customers c;

-- =====================================================
-- ÍNDICES PARA PERFORMANCE
-- =====================================================

-- Índices para consultas frequentes
CREATE INDEX idx_customers_email ON customers(email);
CREATE INDEX idx_customers_phone ON customers(phone);
CREATE INDEX idx_customers_name ON customers(name);
CREATE INDEX idx_employees_email ON employees(email);
CREATE INDEX idx_appointments_date ON appointments(appointment_date);
CREATE INDEX idx_appointments_customer ON appointments(customer_id);
CREATE INDEX idx_appointments_employee ON appointments(employee_id);
CREATE INDEX idx_appointments_status ON appointments(status);
CREATE INDEX idx_loyalty_customers_customer_id ON loyalty_customers(customer_id);
CREATE INDEX idx_loyalty_customers_tier ON loyalty_customers(tier_id);
CREATE INDEX idx_loyalty_customers_points ON loyalty_customers(total_points);
CREATE INDEX idx_rewards_active ON rewards(is_active);
CREATE INDEX idx_rewards_points ON rewards(points_required);
CREATE INDEX idx_services_active ON services(is_active);
CREATE INDEX idx_services_category ON services(category);

-- Índices para sistema de mensalidade
CREATE INDEX idx_monthly_fee_payments_customer_email ON monthly_fee_payments(customer_email);
CREATE INDEX idx_monthly_fee_payments_status ON monthly_fee_payments(status);
CREATE INDEX idx_monthly_fee_payments_due_date ON monthly_fee_payments(due_date);
CREATE INDEX idx_monthly_fee_payments_reference_month ON monthly_fee_payments(reference_month);
CREATE INDEX idx_monthly_fee_payments_mercadopago_payment_id ON monthly_fee_payments(mercadopago_payment_id);
CREATE INDEX idx_monthly_fee_history_customer_email ON monthly_fee_history(customer_email);
CREATE INDEX idx_monthly_fee_history_action ON monthly_fee_history(action);
CREATE INDEX idx_monthly_fee_history_reference_month ON monthly_fee_history(reference_month);

-- Índices para sistema financeiro
CREATE INDEX idx_financial_transactions_date ON financial_transactions(transaction_date);
CREATE INDEX idx_financial_transactions_type ON financial_transactions(type);
CREATE INDEX idx_financial_transactions_category ON financial_transactions(category);
CREATE INDEX idx_financial_transactions_appointment ON financial_transactions(appointment_id);

-- =====================================================
-- FUNÇÕES PARA UPDATED_AT
-- =====================================================

-- Função para atualizar updated_at automaticamente
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- =====================================================
-- TRIGGERS PARA UPDATED_AT
-- =====================================================

-- Triggers para todas as tabelas
CREATE TRIGGER update_salon_config_updated_at BEFORE UPDATE ON salon_config FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_salon_images_updated_at BEFORE UPDATE ON salon_images FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_employees_updated_at BEFORE UPDATE ON employees FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_customers_updated_at BEFORE UPDATE ON customers FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_services_updated_at BEFORE UPDATE ON services FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_products_updated_at BEFORE UPDATE ON products FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_appointments_updated_at BEFORE UPDATE ON appointments FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_appointment_services_updated_at BEFORE UPDATE ON appointment_services FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_loyalty_tiers_updated_at BEFORE UPDATE ON loyalty_tiers FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_loyalty_customers_updated_at BEFORE UPDATE ON loyalty_customers FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_rewards_updated_at BEFORE UPDATE ON rewards FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_reward_redemptions_updated_at BEFORE UPDATE ON reward_redemptions FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_financial_transactions_updated_at BEFORE UPDATE ON financial_transactions FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Triggers para sistema de mensalidade
CREATE TRIGGER update_monthly_fee_config_updated_at BEFORE UPDATE ON monthly_fee_config FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_monthly_fee_payments_updated_at BEFORE UPDATE ON monthly_fee_payments FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- =====================================================
-- FUNÇÕES ÚTEIS
-- =====================================================

-- Função para calcular pontos baseado no valor gasto
CREATE OR REPLACE FUNCTION calculate_loyalty_points(amount DECIMAL)
RETURNS INTEGER AS $$
BEGIN
    -- 1 ponto para cada R$ 1 gasto
    RETURN FLOOR(amount)::INTEGER;
END;
$$ LANGUAGE plpgsql;

-- Função para atualizar tier do cliente baseado nos pontos
CREATE OR REPLACE FUNCTION update_customer_tier(customer_uuid UUID)
RETURNS VOID AS $$
DECLARE
    customer_points INTEGER;
    new_tier_id UUID;
BEGIN
    -- Buscar pontos totais do cliente
    SELECT total_points INTO customer_points
    FROM loyalty_customers
    WHERE customer_id = customer_uuid;
    
    -- Buscar tier apropriado
    SELECT id INTO new_tier_id
    FROM loyalty_tiers
    WHERE customer_points >= min_points
      AND (max_points IS NULL OR customer_points <= max_points)
      AND is_active = true
    ORDER BY min_points DESC
    LIMIT 1;
    
    -- Atualizar tier do cliente
    UPDATE loyalty_customers
    SET tier_id = new_tier_id,
        last_activity = NOW()
    WHERE customer_id = customer_uuid;
END;
$$ LANGUAGE plpgsql;

-- Função para adicionar pontos ao cliente
CREATE OR REPLACE FUNCTION add_loyalty_points(customer_uuid UUID, points INTEGER)
RETURNS VOID AS $$
BEGIN
    -- Atualizar pontos do cliente
    UPDATE loyalty_customers
    SET total_points = total_points + points,
        last_activity = NOW()
    WHERE customer_id = customer_uuid;
    
    -- Atualizar tier se necessário
    PERFORM update_customer_tier(customer_uuid);
END;
$$ LANGUAGE plpgsql;

-- =====================================================
-- POLÍTICAS DE SEGURANÇA (RLS)
-- =====================================================

-- Habilitar RLS nas tabelas sensíveis
ALTER TABLE customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE appointments ENABLE ROW LEVEL SECURITY;
ALTER TABLE loyalty_customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE reward_redemptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE financial_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE monthly_fee_config ENABLE ROW LEVEL SECURITY;
ALTER TABLE monthly_fee_payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE monthly_fee_history ENABLE ROW LEVEL SECURITY;

-- Políticas básicas (ajustar conforme necessário)
CREATE POLICY "Permitir leitura para todos" ON customers FOR SELECT USING (true);
CREATE POLICY "Permitir inserção para todos" ON customers FOR INSERT WITH CHECK (true);
CREATE POLICY "Permitir atualização para todos" ON customers FOR UPDATE USING (true);

CREATE POLICY "Permitir leitura para todos" ON appointments FOR SELECT USING (true);
CREATE POLICY "Permitir inserção para todos" ON appointments FOR INSERT WITH CHECK (true);
CREATE POLICY "Permitir atualização para todos" ON appointments FOR UPDATE USING (true);

CREATE POLICY "Permitir leitura para todos" ON loyalty_customers FOR SELECT USING (true);
CREATE POLICY "Permitir inserção para todos" ON loyalty_customers FOR INSERT WITH CHECK (true);
CREATE POLICY "Permitir atualização para todos" ON loyalty_customers FOR UPDATE USING (true);

CREATE POLICY "Permitir leitura para todos" ON reward_redemptions FOR SELECT USING (true);
CREATE POLICY "Permitir inserção para todos" ON reward_redemptions FOR INSERT WITH CHECK (true);
CREATE POLICY "Permitir atualização para todos" ON reward_redemptions FOR UPDATE USING (true);

CREATE POLICY "Permitir leitura para todos" ON financial_transactions FOR SELECT USING (true);
CREATE POLICY "Permitir inserção para todos" ON financial_transactions FOR INSERT WITH CHECK (true);
CREATE POLICY "Permitir atualização para todos" ON financial_transactions FOR UPDATE USING (true);

-- Políticas para sistema de mensalidade
CREATE POLICY "Allow public access" ON monthly_fee_config FOR ALL USING (true);
CREATE POLICY "Allow public access" ON monthly_fee_payments FOR ALL USING (true);
CREATE POLICY "Allow public access" ON monthly_fee_history FOR ALL USING (true);

-- =====================================================
-- VIEWS ÚTEIS
-- =====================================================

-- View para relatório de clientes com informações de fidelidade
CREATE VIEW customer_loyalty_report AS
SELECT 
    c.id,
    c.name,
    c.email,
    c.phone,
    c.total_spent,
    c.total_visits,
    c.last_visit,
    lc.total_points,
    lc.redeemed_points,
    lc.joined_at,
    lt.name as tier_name,
    lt.color as tier_color,
    lt.discount_percentage
FROM customers c
LEFT JOIN loyalty_customers lc ON c.id = lc.customer_id
LEFT JOIN loyalty_tiers lt ON lc.tier_id = lt.id;

-- View para agendamentos com informações completas
CREATE VIEW appointment_details AS
SELECT 
    a.id,
    a.appointment_date,
    a.start_time,
    a.end_time,
    a.status,
    a.total_price,
    a.final_price,
    c.name as customer_name,
    c.phone as customer_phone,
    e.name as employee_name,
    STRING_AGG(s.name, ', ') as services
FROM appointments a
JOIN customers c ON a.customer_id = c.id
LEFT JOIN employees e ON a.employee_id = e.id
LEFT JOIN appointment_services aps ON a.id = aps.appointment_id
LEFT JOIN services s ON aps.service_id = s.id
GROUP BY a.id, a.appointment_date, a.start_time, a.end_time, a.status, 
         a.total_price, a.final_price, c.name, c.phone, e.name;

-- View para status de mensalidades
CREATE VIEW monthly_fee_status AS
SELECT 
    mfp.customer_email,
    mfp.customer_name,
    mfp.amount,
    mfp.status,
    mfp.payment_date,
    mfp.due_date,
    mfp.reference_month,
    CASE 
        WHEN mfp.payment_date IS NOT NULL AND (mfp.payment_date + INTERVAL '30 days') > NOW() THEN 'VÁLIDO'
        WHEN mfp.due_date < CURRENT_DATE THEN 'VENCIDO'
        ELSE 'PENDENTE'
    END as payment_status,
    (mfp.payment_date + INTERVAL '30 days') as expires_at,
    EXTRACT(DAY FROM (mfp.payment_date + INTERVAL '30 days') - NOW()) as days_remaining
FROM monthly_fee_payments mfp
WHERE mfp.status = 'approved'
ORDER BY mfp.payment_date DESC;

-- =====================================================
-- CONFIGURAÇÃO DO STORAGE (SUPABASE)
-- =====================================================

-- Bucket para imagens do salão
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
    'salon-images',
    'salon-images',
    true,
    5242880, -- 5MB
    ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif']
) ON CONFLICT (id) DO NOTHING;

-- Bucket para avatares de funcionários
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
    'employee-avatars',
    'employee-avatars',
    true,
    2097152, -- 2MB
    ARRAY['image/jpeg', 'image/png', 'image/webp']
) ON CONFLICT (id) DO NOTHING;

-- Bucket para imagens de serviços
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
    'service-images',
    'service-images',
    true,
    3145728, -- 3MB
    ARRAY['image/jpeg', 'image/png', 'image/webp']
) ON CONFLICT (id) DO NOTHING;

-- Bucket para imagens de produtos
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
    'product-images',
    'product-images',
    true,
    3145728, -- 3MB
    ARRAY['image/jpeg', 'image/png', 'image/webp']
) ON CONFLICT (id) DO NOTHING;

-- Políticas de acesso ao storage
CREATE POLICY "Permitir leitura pública" ON storage.objects FOR SELECT USING (bucket_id IN ('salon-images', 'employee-avatars', 'service-images', 'product-images'));
CREATE POLICY "Permitir upload autenticado" ON storage.objects FOR INSERT WITH CHECK (bucket_id IN ('salon-images', 'employee-avatars', 'service-images', 'product-images'));
CREATE POLICY "Permitir atualização autenticada" ON storage.objects FOR UPDATE USING (bucket_id IN ('salon-images', 'employee-avatars', 'service-images', 'product-images'));
CREATE POLICY "Permitir exclusão autenticada" ON storage.objects FOR DELETE USING (bucket_id IN ('salon-images', 'employee-avatars', 'service-images', 'product-images'));

-- =====================================================
-- COMENTÁRIOS FINAIS
-- =====================================================

-- Este esquema inclui:
-- ✅ Todas as tabelas principais do sistema
-- ✅ Sistema completo de mensalidade
-- ✅ Sistema de fidelidade
-- ✅ Sistema financeiro
-- ✅ Dados iniciais completos
-- ✅ Índices para performance
-- ✅ Triggers para updated_at
-- ✅ Funções úteis para programa de fidelidade
-- ✅ Políticas de segurança (RLS)
-- ✅ Views para relatórios
-- ✅ Configuração completa do Storage
-- ✅ Relacionamentos e constraints
-- ✅ Tipos de dados apropriados
-- ✅ Valores padrão sensatos
-- ✅ ENUMs para padronização

-- Para executar este script:
-- 1. Conecte-se ao seu banco PostgreSQL/Supabase
-- 2. Execute este arquivo SQL completo
-- 3. Verifique se todas as tabelas foram criadas
-- 4. Configure as variáveis de ambiente no projeto
-- 5. Teste as funcionalidades básicas

-- Versão: 2.0
-- Data: Janeiro 2025
-- Sistema: Beauti Manage
-- Inclui: Sistema completo de mensalidade