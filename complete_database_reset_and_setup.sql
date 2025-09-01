-- =====================================================
-- BEAUTI MANAGE - SCRIPT SQL CONSOLIDADO DEFINITIVO
-- Versão: 3.0 - Janeiro 2025
-- Consolidação de TODOS os arquivos SQL do projeto
-- =====================================================

-- =====================================================
-- LIMPEZA COMPLETA DO BANCO DE DADOS
-- =====================================================

-- Remover views primeiro (não dependem de tabelas específicas)
DROP VIEW IF EXISTS monthly_fee_status;
DROP VIEW IF EXISTS appointment_details;
DROP VIEW IF EXISTS customer_loyalty_report;

-- Remover funções (com CASCADE para remover triggers dependentes)
DROP FUNCTION IF EXISTS update_updated_at_column() CASCADE;
DROP FUNCTION IF EXISTS add_loyalty_points(UUID, INTEGER) CASCADE;
DROP FUNCTION IF EXISTS update_customer_tier(UUID) CASCADE;
DROP FUNCTION IF EXISTS calculate_loyalty_points(DECIMAL) CASCADE;
DROP FUNCTION IF EXISTS check_payment_status(UUID) CASCADE;
DROP FUNCTION IF EXISTS create_payment_period(UUID, INTEGER) CASCADE;

-- Remover tabelas (ordem correta para evitar conflitos de FK)
DROP TABLE IF EXISTS monthly_fee_history CASCADE;
DROP TABLE IF EXISTS monthly_fee_payments CASCADE;
DROP TABLE IF EXISTS monthly_fee_config CASCADE;
DROP TABLE IF EXISTS financial_transactions CASCADE;
DROP TABLE IF EXISTS reward_redemptions CASCADE;
DROP TABLE IF EXISTS rewards CASCADE;
DROP TABLE IF EXISTS loyalty_customers CASCADE;
DROP TABLE IF EXISTS loyalty_tiers CASCADE;
DROP TABLE IF EXISTS appointment_services CASCADE;
DROP TABLE IF EXISTS appointments CASCADE;
DROP TABLE IF EXISTS services CASCADE;
DROP TABLE IF EXISTS products CASCADE;
DROP TABLE IF EXISTS customers CASCADE;
DROP TABLE IF EXISTS employees CASCADE;
DROP TABLE IF EXISTS salon_images CASCADE;
DROP TABLE IF EXISTS salon_config CASCADE;
DROP TABLE IF EXISTS payments CASCADE;

-- Remover tipos personalizados
DROP TYPE IF EXISTS payment_method CASCADE;
DROP TYPE IF EXISTS payment_status CASCADE;
DROP TYPE IF EXISTS appointment_status CASCADE;

-- =====================================================
-- EXTENSÕES NECESSÁRIAS
-- =====================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";

-- =====================================================
-- TIPOS PERSONALIZADOS (ENUMS)
-- =====================================================

CREATE TYPE payment_method AS ENUM (
    'dinheiro',
    'cartao_credito', 
    'cartao_debito',
    'pix',
    'transferencia',
    'mercadopago'
);

CREATE TYPE payment_status AS ENUM (
    'pendente',
    'pago',
    'parcial',
    'cancelado'
);

CREATE TYPE appointment_status AS ENUM (
    'agendado',
    'confirmado',
    'em_andamento',
    'concluido',
    'cancelado',
    'nao_compareceu'
);

-- =====================================================
-- CRIAÇÃO DAS TABELAS (SEM FOREIGN KEYS)
-- =====================================================

-- Configurações do salão
CREATE TABLE salon_config (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL DEFAULT 'Beauti Manage',
    address TEXT,
    phone VARCHAR(20),
    email VARCHAR(255),
    website VARCHAR(255),
    instagram VARCHAR(255),
    facebook VARCHAR(255),
    whatsapp VARCHAR(20),
    logo_url TEXT,
    welcome_image_url TEXT,
    opening_hours JSONB DEFAULT '{
        "monday": {"open": "09:00", "close": "18:00", "closed": false},
        "tuesday": {"open": "09:00", "close": "18:00", "closed": false},
        "wednesday": {"open": "09:00", "close": "18:00", "closed": false},
        "thursday": {"open": "09:00", "close": "18:00", "closed": false},
        "friday": {"open": "09:00", "close": "18:00", "closed": false},
        "saturday": {"open": "09:00", "close": "16:00", "closed": false},
        "sunday": {"open": "10:00", "close": "14:00", "closed": true}
    }',
    services_config JSONB DEFAULT '{}',
    booking_config JSONB DEFAULT '{}',
    notification_config JSONB DEFAULT '{}',
    theme_config JSONB DEFAULT '{}',
    timezone VARCHAR(50) DEFAULT 'America/Sao_Paulo',
    currency VARCHAR(3) DEFAULT 'BRL',
    tax_rate DECIMAL(5,2) DEFAULT 0.00,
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
    email VARCHAR(255) UNIQUE,
    phone VARCHAR(20),
    role VARCHAR(100) DEFAULT 'Funcionário',
    position VARCHAR(255),
    specialties TEXT[],
    bio TEXT,
    avatar_url TEXT,
    is_active BOOLEAN DEFAULT true,
    hire_date DATE DEFAULT CURRENT_DATE,
    salary DECIMAL(10,2),
    commission_rate DECIMAL(5,2) DEFAULT 0.00,
    password VARCHAR(255),
    working_hours JSONB DEFAULT '{
        "monday": {"start": "09:00", "end": "18:00", "available": true},
        "tuesday": {"start": "09:00", "end": "18:00", "available": true},
        "wednesday": {"start": "09:00", "end": "18:00", "available": true},
        "thursday": {"start": "09:00", "end": "18:00", "available": true},
        "friday": {"start": "09:00", "end": "18:00", "available": true},
        "saturday": {"start": "09:00", "end": "16:00", "available": true},
        "sunday": {"start": "10:00", "end": "14:00", "available": false}
    }',
    schedule JSONB DEFAULT '{
        "segunda": {"open": "09:00", "close": "18:00", "closed": false},
        "terca": {"open": "09:00", "close": "18:00", "closed": false},
        "quarta": {"open": "09:00", "close": "18:00", "closed": false},
        "quinta": {"open": "09:00", "close": "18:00", "closed": false},
        "sexta": {"open": "09:00", "close": "18:00", "closed": false},
        "sabado": {"open": "09:00", "close": "16:00", "closed": false},
        "domingo": {"open": "10:00", "close": "14:00", "closed": true}
    }',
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
    duration INTEGER NOT NULL,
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
    customer_id UUID NOT NULL,
    employee_id UUID,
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
    appointment_id UUID NOT NULL,
    service_id UUID NOT NULL,
    price DECIMAL(10,2) NOT NULL,
    duration INTEGER NOT NULL,
    employee_id UUID,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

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
    customer_id UUID NOT NULL,
    total_points INTEGER DEFAULT 0,
    redeemed_points INTEGER DEFAULT 0,
    tier_id UUID,
    joined_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    last_activity TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    referral_code VARCHAR(20) UNIQUE,
    referred_by UUID,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Recompensas disponíveis
CREATE TABLE rewards (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    description TEXT,
    points_required INTEGER NOT NULL,
    reward_type VARCHAR(50) NOT NULL,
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
    customer_id UUID NOT NULL,
    reward_id UUID NOT NULL,
    appointment_id UUID,
    points_used INTEGER NOT NULL,
    redeemed_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    used_at TIMESTAMP WITH TIME ZONE,
    status VARCHAR(50) DEFAULT 'ativo',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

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
    reference_month DATE NOT NULL,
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

-- Transações financeiras
CREATE TABLE financial_transactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    type VARCHAR(50) NOT NULL,
    category VARCHAR(100) NOT NULL,
    description TEXT NOT NULL,
    amount DECIMAL(10,2) NOT NULL,
    payment_method payment_method DEFAULT 'dinheiro',
    appointment_id UUID,
    employee_id UUID,
    transaction_date DATE NOT NULL,
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tabela de pagamentos (compatibilidade)
CREATE TABLE payments (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID,
    stripe_session_id TEXT,
    stripe_payment_intent_id TEXT,
    amount INTEGER NOT NULL,
    currency TEXT DEFAULT 'brl',
    status TEXT NOT NULL DEFAULT 'pending',
    payment_date TIMESTAMP WITH TIME ZONE,
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- =====================================================
-- ADIÇÃO DAS FOREIGN KEYS
-- =====================================================

ALTER TABLE appointments ADD CONSTRAINT appointments_customer_id_fkey FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE;
ALTER TABLE appointments ADD CONSTRAINT appointments_employee_id_fkey FOREIGN KEY (employee_id) REFERENCES employees(id) ON DELETE CASCADE;
ALTER TABLE appointment_services ADD CONSTRAINT appointment_services_appointment_id_fkey FOREIGN KEY (appointment_id) REFERENCES appointments(id) ON DELETE CASCADE;
ALTER TABLE appointment_services ADD CONSTRAINT appointment_services_service_id_fkey FOREIGN KEY (service_id) REFERENCES services(id) ON DELETE CASCADE;
ALTER TABLE appointment_services ADD CONSTRAINT appointment_services_employee_id_fkey FOREIGN KEY (employee_id) REFERENCES employees(id) ON DELETE SET NULL;
ALTER TABLE loyalty_customers ADD CONSTRAINT loyalty_customers_customer_id_fkey FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE;
ALTER TABLE loyalty_customers ADD CONSTRAINT loyalty_customers_tier_id_fkey FOREIGN KEY (tier_id) REFERENCES loyalty_tiers(id) ON DELETE SET NULL;
ALTER TABLE loyalty_customers ADD CONSTRAINT loyalty_customers_referred_by_fkey FOREIGN KEY (referred_by) REFERENCES loyalty_customers(id) ON DELETE SET NULL;
ALTER TABLE reward_redemptions ADD CONSTRAINT reward_redemptions_customer_id_fkey FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE;
ALTER TABLE reward_redemptions ADD CONSTRAINT reward_redemptions_reward_id_fkey FOREIGN KEY (reward_id) REFERENCES rewards(id) ON DELETE CASCADE;
ALTER TABLE reward_redemptions ADD CONSTRAINT reward_redemptions_appointment_id_fkey FOREIGN KEY (appointment_id) REFERENCES appointments(id) ON DELETE SET NULL;
ALTER TABLE financial_transactions ADD CONSTRAINT financial_transactions_appointment_id_fkey FOREIGN KEY (appointment_id) REFERENCES appointments(id) ON DELETE SET NULL;
ALTER TABLE financial_transactions ADD CONSTRAINT financial_transactions_employee_id_fkey FOREIGN KEY (employee_id) REFERENCES employees(id) ON DELETE SET NULL;

-- =====================================================
-- DADOS INICIAIS COMPLETOS
-- =====================================================

-- Configuração inicial do salão
INSERT INTO salon_config (name, address, phone, email, whatsapp, instagram, facebook) VALUES (
    'Beauti Manage - Salão de Beleza',
    'Rua das Flores, 123 - Centro - São Paulo/SP',
    '(11) 99999-9999',
    'contato@beautimanage.com',
    '5511999999999',
    '@beautimanage',
    'beautimanage'
);

-- Funcionários iniciais com senhas
INSERT INTO employees (name, email, role, position, specialties, is_active, password, salary, commission_rate, schedule) VALUES 
(
    'Administrador',
    'thelo1980@gmail.com',
    'Administrador',
    'Gerente Geral',
    ARRAY['Gestão', 'Atendimento', 'Financeiro'],
    true,
    'msa198320',
    5000.00,
    0.00,
    '{
        "segunda": {"open": "09:00", "close": "18:00", "closed": false},
        "terca": {"open": "09:00", "close": "18:00", "closed": false},
        "quarta": {"open": "09:00", "close": "18:00", "closed": false},
        "quinta": {"open": "09:00", "close": "18:00", "closed": false},
        "sexta": {"open": "09:00", "close": "18:00", "closed": false},
        "sabado": {"open": "09:00", "close": "16:00", "closed": false},
        "domingo": {"open": "10:00", "close": "14:00", "closed": true}
    }'::jsonb
),
(
    'Admin Secundário',
    'admin@salao.com',
    'Administrador',
    'Supervisor',
    ARRAY['Gestão', 'Atendimento'],
    true,
    'senha123',
    3500.00,
    0.00,
    '{
        "segunda": {"open": "09:00", "close": "18:00", "closed": false},
        "terca": {"open": "09:00", "close": "18:00", "closed": false},
        "quarta": {"open": "09:00", "close": "18:00", "closed": false},
        "quinta": {"open": "09:00", "close": "18:00", "closed": false},
        "sexta": {"open": "09:00", "close": "18:00", "closed": false},
        "sabado": {"open": "09:00", "close": "16:00", "closed": false},
        "domingo": {"open": "10:00", "close": "14:00", "closed": true}
    }'::jsonb
),
(
    'Marcelo Silva',
    'marcelo@gmail.com',
    'Cabeleireiro',
    'Cabeleireiro Senior',
    ARRAY['Cortes Masculinos', 'Barba', 'Bigode', 'Coloração'],
    true,
    'senha123',
    2800.00,
    15.00,
    '{
        "segunda": {"open": "09:00", "close": "18:00", "closed": false},
        "terca": {"open": "09:00", "close": "18:00", "closed": false},
        "quarta": {"open": "09:00", "close": "18:00", "closed": false},
        "quinta": {"open": "09:00", "close": "18:00", "closed": false},
        "sexta": {"open": "09:00", "close": "18:00", "closed": false},
        "sabado": {"open": "09:00", "close": "16:00", "closed": false},
        "domingo": {"open": "10:00", "close": "14:00", "closed": true}
    }'::jsonb
),
(
    'Margarida Santos',
    'margarida@gmail.com',
    'Cabeleireira',
    'Cabeleireira Senior',
    ARRAY['Cortes Femininos', 'Coloração', 'Tratamentos', 'Penteados'],
    true,
    'senha123',
    2800.00,
    15.00,
    '{
        "segunda": {"open": "09:00", "close": "18:00", "closed": false},
        "terca": {"open": "09:00", "close": "18:00", "closed": false},
        "quarta": {"open": "09:00", "close": "18:00", "closed": false},
        "quinta": {"open": "09:00", "close": "18:00", "closed": false},
        "sexta": {"open": "09:00", "close": "18:00", "closed": false},
        "sabado": {"open": "09:00", "close": "16:00", "closed": false},
        "domingo": {"open": "10:00", "close": "14:00", "closed": true}
    }'::jsonb
),
(
    'Ana Costa',
    'ana@beautimanage.com',
    'Manicure',
    'Nail Designer',
    ARRAY['Manicure', 'Pedicure', 'Nail Art', 'Alongamento'],
    true,
    'senha123',
    2200.00,
    10.00,
    '{
        "segunda": {"open": "09:00", "close": "18:00", "closed": false},
        "terca": {"open": "09:00", "close": "18:00", "closed": false},
        "quarta": {"open": "09:00", "close": "18:00", "closed": false},
        "quinta": {"open": "09:00", "close": "18:00", "closed": false},
        "sexta": {"open": "09:00", "close": "18:00", "closed": false},
        "sabado": {"open": "09:00", "close": "16:00", "closed": false},
        "domingo": {"open": "10:00", "close": "14:00", "closed": true}
    }'::jsonb
),
(
    'João Barbeiro',
    'joao@beautimanage.com',
    'Barbeiro',
    'Barbeiro Especialista',
    ARRAY['Cortes Masculinos', 'Barba', 'Bigode', 'Sobrancelha'],
    true,
    'senha123',
    2500.00,
    12.00,
    '{
        "segunda": {"open": "09:00", "close": "18:00", "closed": false},
        "terca": {"open": "09:00", "close": "18:00", "closed": false},
        "quarta": {"open": "09:00", "close": "18:00", "closed": false},
        "quinta": {"open": "09:00", "close": "18:00", "closed": false},
        "sexta": {"open": "09:00", "close": "18:00", "closed": false},
        "sabado": {"open": "09:00", "close": "16:00", "closed": false},
        "domingo": {"open": "10:00", "close": "14:00", "closed": true}
    }'::jsonb
);

-- Clientes de exemplo
INSERT INTO customers (name, email, phone, birth_date, address, total_spent, total_visits, last_visit) VALUES 
(
    'Fernanda Lima',
    'fernanda@email.com',
    '(11) 91111-1111',
    '1985-03-15',
    'Rua das Palmeiras, 456 - Jardins - São Paulo/SP',
    450.00,
    8,
    '2024-01-15'
),
(
    'Roberto Mendes',
    'roberto@email.com',
    '(11) 92222-2222',
    '1978-07-22',
    'Av. Paulista, 1000 - Bela Vista - São Paulo/SP',
    320.00,
    5,
    '2024-01-10'
),
(
    'Juliana Rocha',
    'juliana@email.com',
    '(11) 93333-3333',
    '1992-11-08',
    'Rua Augusta, 789 - Consolação - São Paulo/SP',
    680.00,
    12,
    '2024-01-18'
),
(
    'Carlos Oliveira',
    'carlos@email.com',
    '(11) 94444-4444',
    '1980-05-30',
    'Rua Oscar Freire, 321 - Jardins - São Paulo/SP',
    1200.00,
    15,
    '2024-01-20'
),
(
    'Patrícia Santos',
    'patricia@email.com',
    '(11) 95555-5555',
    '1988-09-12',
    'Alameda Santos, 654 - Jardins - São Paulo/SP',
    890.00,
    10,
    '2024-01-16'
),
(
    'Bruno Costa',
    'bruno@email.com',
    '(11) 96666-6666',
    '1990-04-25',
    'Rua da Consolação, 987 - Consolação - São Paulo/SP',
    560.00,
    7,
    '2024-01-12'
),
(
    'Camila Ferreira',
    'camila@email.com',
    '(11) 97777-7777',
    '1987-08-14',
    'Av. Faria Lima, 2500 - Itaim Bibi - São Paulo/SP',
    1350.00,
    18,
    '2024-01-22'
),
(
    'Diego Almeida',
    'diego@email.com',
    '(11) 98888-8888',
    '1983-12-03',
    'Rua Haddock Lobo, 456 - Cerqueira César - São Paulo/SP',
    780.00,
    11,
    '2024-01-19'
);

-- Serviços completos
INSERT INTO services (name, description, price, duration, category) VALUES 
('Corte Feminino', 'Corte de cabelo feminino com lavagem e finalização', 80.00, 60, 'Cabelo'),
('Corte Masculino', 'Corte de cabelo masculino tradicional', 35.00, 30, 'Cabelo'),
('Corte Infantil', 'Corte de cabelo para crianças até 12 anos', 25.00, 30, 'Cabelo'),
('Coloração Completa', 'Coloração completa do cabelo com produtos premium', 150.00, 120, 'Cabelo'),
('Mechas', 'Aplicação de mechas com técnica profissional', 120.00, 90, 'Cabelo'),
('Luzes', 'Aplicação de luzes para iluminar o cabelo', 100.00, 75, 'Cabelo'),
('Hidratação', 'Tratamento de hidratação profunda', 60.00, 45, 'Cabelo'),
('Cauterização', 'Tratamento de cauterização capilar', 80.00, 60, 'Cabelo'),
('Botox Capilar', 'Tratamento de botox para cabelos danificados', 120.00, 90, 'Cabelo'),
('Escova Progressiva', 'Alisamento com escova progressiva', 200.00, 180, 'Cabelo'),
('Relaxamento', 'Relaxamento químico do cabelo', 180.00, 150, 'Cabelo'),
('Penteado Simples', 'Penteado para o dia a dia', 50.00, 30, 'Cabelo'),
('Penteado Festa', 'Penteado elaborado para eventos especiais', 100.00, 60, 'Cabelo'),
('Penteado Noiva', 'Penteado especial para noivas', 150.00, 90, 'Cabelo'),
('Manicure', 'Cuidados completos para as unhas das mãos', 25.00, 30, 'Unhas'),
('Pedicure', 'Cuidados completos para as unhas dos pés', 30.00, 40, 'Unhas'),
('Manicure + Pedicure', 'Combo completo de cuidados para unhas', 50.00, 60, 'Unhas'),
('Nail Art', 'Decoração artística das unhas', 40.00, 45, 'Unhas'),
('Alongamento Gel', 'Alongamento de unhas com gel', 80.00, 90, 'Unhas'),
('Alongamento Fibra', 'Alongamento de unhas com fibra de vidro', 70.00, 80, 'Unhas'),
('Manutenção Alongamento', 'Manutenção do alongamento de unhas', 50.00, 60, 'Unhas'),
('Barba', 'Corte e modelagem de barba', 25.00, 20, 'Barba'),
('Bigode', 'Modelagem de bigode', 15.00, 15, 'Barba'),
('Barba + Bigode', 'Combo completo de barba e bigode', 35.00, 30, 'Barba'),
('Sobrancelha Masculina', 'Design de sobrancelha masculina', 20.00, 20, 'Sobrancelha'),
('Sobrancelha Feminina', 'Design de sobrancelha feminina', 30.00, 25, 'Sobrancelha'),
('Henna Sobrancelha', 'Aplicação de henna nas sobrancelhas', 40.00, 35, 'Sobrancelha'),
('Micropigmentação Sobrancelha', 'Micropigmentação para sobrancelhas', 300.00, 120, 'Sobrancelha'),
('Limpeza de Pele', 'Limpeza facial profunda', 80.00, 60, 'Estética'),
('Peeling Facial', 'Peeling químico facial', 120.00, 45, 'Estética'),
('Massagem Relaxante', 'Massagem corporal relaxante', 100.00, 60, 'Estética'),
('Drenagem Linfática', 'Drenagem linfática corporal', 80.00, 50, 'Estética');

-- Produtos
INSERT INTO products (name, description, brand, category, price, cost, stock_quantity, min_stock_level) VALUES 
('Shampoo Hidratante 300ml', 'Shampoo para cabelos ressecados', 'L\'Oréal', 'Cabelo', 45.00, 25.00, 20, 5),
('Condicionador Nutritivo 300ml', 'Condicionador para nutrição capilar', 'L\'Oréal', 'Cabelo', 50.00, 28.00, 18, 5),
('Máscara de Hidratação 250g', 'Máscara intensiva para hidratação', 'Kerastase', 'Cabelo', 80.00, 45.00, 12, 3),
('Tinta Permanente', 'Coloração permanente profissional', 'Wella', 'Cabelo', 35.00, 20.00, 30, 8),
('Descolorante 500g', 'Pó descolorante para mechas', 'Schwarzkopf', 'Cabelo', 25.00, 15.00, 25, 6),
('Água Oxigenada 20vol', 'Oxidante para coloração', 'Wella', 'Cabelo', 15.00, 8.00, 40, 10),
('Botox Capilar 1kg', 'Tratamento de botox profissional', 'Inoar', 'Cabelo', 120.00, 70.00, 8, 2),
('Escova Progressiva 1L', 'Alisante sem formol', 'Portier', 'Cabelo', 180.00, 100.00, 6, 2),
('Esmalte Vermelho', 'Esmalte vermelho clássico', 'Risqué', 'Unhas', 8.00, 4.00, 50, 10),
('Esmalte Rosa', 'Esmalte rosa suave', 'Impala', 'Unhas', 8.00, 4.00, 45, 10),
('Esmalte Nude', 'Esmalte nude elegante', 'Colorama', 'Unhas', 8.00, 4.00, 40, 10),
('Base Fortalecedora', 'Base fortalecedora para unhas', 'Impala', 'Unhas', 12.00, 6.00, 30, 8),
('Top Coat', 'Finalizador para esmalte', 'Risqué', 'Unhas', 10.00, 5.00, 35, 8),
('Removedor sem Acetona', 'Removedor de esmalte suave', 'Colorama', 'Unhas', 6.00, 3.00, 40, 10),
('Gel para Alongamento', 'Gel UV para alongamento', 'Nail Plus', 'Unhas', 45.00, 25.00, 15, 5),
('Fibra de Vidro', 'Fibra para alongamento', 'Nail Art', 'Unhas', 35.00, 20.00, 20, 5),
('Creme Hidratante Mãos', 'Hidratante para as mãos', 'Natura', 'Cuidados', 25.00, 12.00, 25, 8),
('Óleo para Cutículas', 'Óleo nutritivo para cutículas', 'Sally Hansen', 'Cuidados', 18.00, 10.00, 30, 8);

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
('Desconto 30%', 'Desconto de 30% em qualquer serviço', 400, 'desconto', 30.00, 25, '2024-12-31'),
('Manicure Grátis', 'Uma sessão de manicure gratuita', 150, 'servico_gratis', 25.00, 50, '2024-12-31'),
('Pedicure Grátis', 'Uma sessão de pedicure gratuita', 180, 'servico_gratis', 30.00, 40, '2024-12-31'),
('Hidratação Grátis', 'Uma sessão de hidratação capilar gratuita', 300, 'servico_gratis', 60.00, 30, '2024-12-31'),
('Corte Grátis', 'Um corte de cabelo gratuito', 400, 'servico_gratis', 80.00, 20, '2024-12-31'),
('Produto Grátis', 'Um produto de até R$ 50 grátis', 250, 'produto_gratis', 50.00, 40, '2024-12-31'),
('Upgrade de Serviço', 'Upgrade gratuito para serviço premium', 400, 'upgrade', 80.00, 20, '2024-12-31'),
('Cashback R$ 30', 'Crédito de R$ 30 para próxima visita', 350, 'cashback', 30.00, 25, '2024-12-31'),
('Cashback R$ 50', 'Crédito de R$ 50 para próxima visita', 500, 'cashback', 50.00, 15, '2024-12-31');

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
);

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
    UPPER(SUBSTRING(c.name FROM 1 FOR 3) || SUBSTRING(COALESCE(c.phone, '0000') FROM -4))
FROM customers c;

-- Agendamentos de exemplo
INSERT INTO appointments (customer_id, employee_id, appointment_date, start_time, end_time, status, total_price, final_price, payment_status) 
SELECT 
    c.id,
    e.id,
    CURRENT_DATE + (RANDOM() * 30)::INTEGER,
    ('09:00'::TIME + (RANDOM() * INTERVAL '8 hours')),
    ('10:00'::TIME + (RANDOM() * INTERVAL '8 hours')),
    'agendado',
    80.00 + (RANDOM() * 120)::DECIMAL(10,2),
    80.00 + (RANDOM() * 120)::DECIMAL(10,2),
    'pendente'
FROM customers c
CROSS JOIN employees e
WHERE e.role != 'Administrador'
LIMIT 15;

-- =====================================================
-- ÍNDICES PARA PERFORMANCE
-- =====================================================

CREATE INDEX idx_customers_email ON customers(email);
CREATE INDEX idx_customers_phone ON customers(phone);
CREATE INDEX idx_customers_name ON customers(name);
CREATE INDEX idx_employees_email ON employees(email);
CREATE INDEX idx_employees_position ON employees(position);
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
CREATE INDEX idx_monthly_fee_payments_customer_email ON monthly_fee_payments(customer_email);
CREATE INDEX idx_monthly_fee_payments_status ON monthly_fee_payments(status);
CREATE INDEX idx_monthly_fee_payments_due_date ON monthly_fee_payments(due_date);
CREATE INDEX idx_financial_transactions_date ON financial_transactions(transaction_date);
CREATE INDEX idx_financial_transactions_type ON financial_transactions(type);
CREATE INDEX idx_payments_user_id ON payments(user_id);
CREATE INDEX idx_payments_status ON payments(status);
CREATE INDEX idx_payments_expires_at ON payments(expires_at);

-- =====================================================
-- FUNÇÕES ÚTEIS
-- =====================================================

-- Função para atualizar updated_at automaticamente
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Função para calcular pontos baseado no valor gasto
CREATE OR REPLACE FUNCTION calculate_loyalty_points(amount DECIMAL)
RETURNS INTEGER AS $$
BEGIN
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
    SELECT total_points INTO customer_points
    FROM loyalty_customers
    WHERE customer_id = customer_uuid;
    
    SELECT id INTO new_tier_id
    FROM loyalty_tiers
    WHERE customer_points >= min_points
      AND (max_points IS NULL OR customer_points <= max_points)
      AND is_active = true
    ORDER BY min_points DESC
    LIMIT 1;
    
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
    UPDATE loyalty_customers
    SET total_points = total_points + points,
        last_activity = NOW()
    WHERE customer_id = customer_uuid;
    
    PERFORM update_customer_tier(customer_uuid);
END;
$$ LANGUAGE plpgsql;

-- Função para verificar se o pagamento está válido
CREATE OR REPLACE FUNCTION check_payment_status(user_uuid UUID)
RETURNS BOOLEAN AS $$
DECLARE
  latest_payment payments%ROWTYPE;
BEGIN
  SELECT * INTO latest_payment
  FROM payments
  WHERE user_id = user_uuid
    AND status = 'paid'
  ORDER BY payment_date DESC
  LIMIT 1;
  
  IF latest_payment.id IS NULL THEN
    RETURN FALSE;
  END IF;
  
  RETURN latest_payment.expires_at > NOW();
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Função para criar um novo período de pagamento
CREATE OR REPLACE FUNCTION create_payment_period(user_uuid UUID, months INTEGER DEFAULT 1)
RETURNS UUID AS $$
DECLARE
  new_payment_id UUID;
  expiry_date TIMESTAMP WITH TIME ZONE;
BEGIN
  expiry_date := NOW() + (months || ' months')::INTERVAL;
  
  INSERT INTO payments (user_id, amount, expires_at, status)
  VALUES (user_uuid, 5000, expiry_date, 'pending')
  RETURNING id INTO new_payment_id;
  
  RETURN new_payment_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- =====================================================
-- TRIGGERS PARA UPDATED_AT
-- =====================================================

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
CREATE TRIGGER update_monthly_fee_config_updated_at BEFORE UPDATE ON monthly_fee_config FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_monthly_fee_payments_updated_at BEFORE UPDATE ON monthly_fee_payments FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_payments_updated_at BEFORE UPDATE ON payments FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- =====================================================
-- POLÍTICAS DE SEGURANÇA (RLS) - CORRIGIDAS
-- =====================================================

-- Habilitar RLS nas tabelas
ALTER TABLE employees ENABLE ROW LEVEL SECURITY;
ALTER TABLE customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE appointments ENABLE ROW LEVEL SECURITY;
ALTER TABLE loyalty_customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE reward_redemptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE financial_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE monthly_fee_config ENABLE ROW LEVEL SECURITY;
ALTER TABLE monthly_fee_payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE monthly_fee_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE payments ENABLE ROW LEVEL SECURITY;

-- Políticas para employees (corrigidas para evitar PGRST204)
CREATE POLICY "employees_full_access" ON employees FOR ALL USING (true);

-- Políticas básicas para outras tabelas
CREATE POLICY "public_read_access" ON customers FOR SELECT USING (true);
CREATE POLICY "public_insert_access" ON customers FOR INSERT WITH CHECK (true);
CREATE POLICY "public_update_access" ON customers FOR UPDATE USING (true);
CREATE POLICY "public_delete_access" ON customers FOR DELETE USING (true);

CREATE POLICY "public_read_access" ON appointments FOR SELECT USING (true);
CREATE POLICY "public_insert_access" ON appointments FOR INSERT WITH CHECK (true);
CREATE POLICY "public_update_access" ON appointments FOR UPDATE USING (true);
CREATE POLICY "public_delete_access" ON appointments FOR DELETE USING (true);

CREATE POLICY "public_read_access" ON loyalty_customers FOR SELECT USING (true);
CREATE POLICY "public_insert_access" ON loyalty_customers FOR INSERT WITH CHECK (true);
CREATE POLICY "public_update_access" ON loyalty_customers FOR UPDATE USING (true);
CREATE POLICY "public_delete_access" ON loyalty_customers FOR DELETE USING (true);

CREATE POLICY "public_read_access" ON reward_redemptions FOR SELECT USING (true);
CREATE POLICY "public_insert_access" ON reward_redemptions FOR INSERT WITH CHECK (true);
CREATE POLICY "public_update_access" ON reward_redemptions FOR UPDATE USING (true);
CREATE POLICY "public_delete_access" ON reward_redemptions FOR DELETE USING (true);

CREATE POLICY "public_read_access" ON financial_transactions FOR SELECT USING (true);
CREATE POLICY "public_insert_access" ON financial_transactions FOR INSERT WITH CHECK (true);
CREATE POLICY "public_update_access" ON financial_transactions FOR UPDATE USING (true);
CREATE POLICY "public_delete_access" ON financial_transactions FOR DELETE USING (true);

CREATE POLICY "public_access" ON monthly_fee_config FOR ALL USING (true);
CREATE POLICY "public_access" ON monthly_fee_payments FOR ALL USING (true);
CREATE POLICY "public_access" ON monthly_fee_history FOR ALL USING (true);

-- Políticas para payments
CREATE POLICY "users_own_payments_select" ON payments FOR SELECT USING (true);
CREATE POLICY "users_own_payments_insert" ON payments FOR INSERT WITH CHECK (true);
CREATE POLICY "users_own_payments_update" ON payments FOR UPDATE USING (true);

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
