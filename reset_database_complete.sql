-- Script SQL Completo para Reset e Recriação do Banco de Dados
-- Sistema de Gerenciamento de Salão de Beleza

-- =====================================================
-- PARTE 1: LIMPEZA DO BANCO DE DADOS
-- =====================================================

-- Desabilitar verificações de chave estrangeira temporariamente
SET session_replication_role = replica;

-- Remover todas as tabelas existentes (em ordem para evitar conflitos de FK)
DROP TABLE IF EXISTS appointment_services CASCADE;
DROP TABLE IF EXISTS appointments CASCADE;
DROP TABLE IF EXISTS loyalty_transactions CASCADE;
DROP TABLE IF EXISTS financial_transactions CASCADE;
DROP TABLE IF EXISTS inventory_movements CASCADE;
DROP TABLE IF EXISTS products CASCADE;
DROP TABLE IF EXISTS services CASCADE;
DROP TABLE IF EXISTS employees CASCADE;
DROP TABLE IF EXISTS customers CASCADE;
DROP TABLE IF EXISTS salon_config CASCADE;

-- Remover tipos ENUM se existirem
DROP TYPE IF EXISTS appointment_status CASCADE;
DROP TYPE IF EXISTS payment_status CASCADE;
DROP TYPE IF EXISTS payment_method CASCADE;
DROP TYPE IF EXISTS transaction_type CASCADE;
DROP TYPE IF EXISTS loyalty_transaction_type CASCADE;

-- Reabilitar verificações de chave estrangeira
SET session_replication_role = DEFAULT;

-- =====================================================
-- PARTE 2: CRIAÇÃO DOS TIPOS ENUM
-- =====================================================

CREATE TYPE appointment_status AS ENUM (
    'agendado',
    'confirmado', 
    'em_andamento',
    'concluido',
    'cancelado',
    'nao_compareceu'
);

CREATE TYPE payment_status AS ENUM (
    'pendente',
    'pago',
    'parcial',
    'cancelado'
);

CREATE TYPE payment_method AS ENUM (
    'dinheiro',
    'cartao_credito',
    'cartao_debito',
    'pix',
    'transferencia'
);

CREATE TYPE transaction_type AS ENUM (
    'receita',
    'despesa'
);

CREATE TYPE loyalty_transaction_type AS ENUM (
    'ganho',
    'resgate'
);

-- =====================================================
-- PARTE 3: CRIAÇÃO DAS TABELAS PRINCIPAIS
-- =====================================================

-- Tabela de Configurações do Salão
CREATE TABLE salon_config (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL DEFAULT 'Meu Salão',
    address TEXT,
    phone VARCHAR(20),
    email VARCHAR(255),
    opening_hours JSONB DEFAULT '{"monday": {"open": "09:00", "close": "18:00"}, "tuesday": {"open": "09:00", "close": "18:00"}, "wednesday": {"open": "09:00", "close": "18:00"}, "thursday": {"open": "09:00", "close": "18:00"}, "friday": {"open": "09:00", "close": "18:00"}, "saturday": {"open": "09:00", "close": "16:00"}, "sunday": {"closed": true}}',
    loyalty_points_rate DECIMAL(5,2) DEFAULT 1.00,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Tabela de Clientes
CREATE TABLE customers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) UNIQUE,
    phone VARCHAR(20),
    birth_date DATE,
    address TEXT,
    notes TEXT,
    preferences JSONB DEFAULT '{}',
    total_spent DECIMAL(10,2) DEFAULT 0.00,
    total_visits INTEGER DEFAULT 0,
    loyalty_points INTEGER DEFAULT 0,
    last_visit DATE,
    avatar_url TEXT,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Tabela de Funcionários
CREATE TABLE employees (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) UNIQUE,
    phone VARCHAR(20),
    position VARCHAR(100),
    hire_date DATE,
    salary DECIMAL(10,2),
    commission_rate DECIMAL(5,2) DEFAULT 0.00,
    specialties TEXT[],
    schedule JSONB DEFAULT '{}',
    avatar_url TEXT,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Tabela de Serviços
CREATE TABLE services (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    description TEXT,
    category VARCHAR(100),
    price DECIMAL(10,2) NOT NULL,
    duration_minutes INTEGER NOT NULL DEFAULT 60,
    commission_rate DECIMAL(5,2) DEFAULT 0.00,
    is_active BOOLEAN DEFAULT true,
    image_url TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Tabela de Produtos
CREATE TABLE products (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    description TEXT,
    brand VARCHAR(100),
    category VARCHAR(100),
    price DECIMAL(10,2) NOT NULL,
    cost DECIMAL(10,2),
    stock_quantity INTEGER DEFAULT 0,
    min_stock_level INTEGER DEFAULT 5,
    barcode VARCHAR(50),
    supplier VARCHAR(255),
    expiry_date DATE,
    is_active BOOLEAN DEFAULT true,
    image_url TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Tabela de Agendamentos
CREATE TABLE appointments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    customer_id UUID NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
    employee_id UUID NOT NULL REFERENCES employees(id) ON DELETE RESTRICT,
    appointment_date DATE NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    status appointment_status DEFAULT 'agendado',
    total_price DECIMAL(10,2) DEFAULT 0.00,
    discount_amount DECIMAL(10,2) DEFAULT 0.00,
    final_price DECIMAL(10,2) DEFAULT 0.00,
    payment_status payment_status DEFAULT 'pendente',
    payment_method payment_method,
    notes TEXT,
    reminder_sent BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Tabela de Relacionamento Agendamento-Serviços
CREATE TABLE appointment_services (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    appointment_id UUID NOT NULL REFERENCES appointments(id) ON DELETE CASCADE,
    service_id UUID NOT NULL REFERENCES services(id) ON DELETE RESTRICT,
    price DECIMAL(10,2) NOT NULL,
    duration_minutes INTEGER NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Tabela de Transações Financeiras
CREATE TABLE financial_transactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    appointment_id UUID REFERENCES appointments(id) ON DELETE SET NULL,
    type transaction_type NOT NULL,
    category VARCHAR(100),
    description TEXT NOT NULL,
    amount DECIMAL(10,2) NOT NULL,
    payment_method payment_method,
    transaction_date DATE NOT NULL DEFAULT CURRENT_DATE,
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Tabela de Movimentações de Estoque
CREATE TABLE inventory_movements (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    type VARCHAR(20) NOT NULL CHECK (type IN ('entrada', 'saida', 'ajuste')),
    quantity INTEGER NOT NULL,
    reason VARCHAR(255),
    cost_per_unit DECIMAL(10,2),
    total_cost DECIMAL(10,2),
    movement_date DATE NOT NULL DEFAULT CURRENT_DATE,
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Tabela de Transações de Fidelidade
CREATE TABLE loyalty_transactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    customer_id UUID NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
    appointment_id UUID REFERENCES appointments(id) ON DELETE SET NULL,
    type loyalty_transaction_type NOT NULL,
    points INTEGER NOT NULL,
    description TEXT,
    transaction_date DATE NOT NULL DEFAULT CURRENT_DATE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- =====================================================
-- PARTE 4: CRIAÇÃO DE ÍNDICES
-- =====================================================

-- Índices para melhor performance
CREATE INDEX idx_customers_email ON customers(email);
CREATE INDEX idx_customers_phone ON customers(phone);
CREATE INDEX idx_customers_active ON customers(is_active);

CREATE INDEX idx_employees_email ON employees(email);
CREATE INDEX idx_employees_active ON employees(is_active);

CREATE INDEX idx_appointments_date ON appointments(appointment_date);
CREATE INDEX idx_appointments_customer ON appointments(customer_id);
CREATE INDEX idx_appointments_employee ON appointments(employee_id);
CREATE INDEX idx_appointments_status ON appointments(status);

CREATE INDEX idx_appointment_services_appointment ON appointment_services(appointment_id);
CREATE INDEX idx_appointment_services_service ON appointment_services(service_id);

CREATE INDEX idx_products_category ON products(category);
CREATE INDEX idx_products_active ON products(is_active);
CREATE INDEX idx_products_stock ON products(stock_quantity);

CREATE INDEX idx_financial_transactions_date ON financial_transactions(transaction_date);
CREATE INDEX idx_financial_transactions_type ON financial_transactions(type);

CREATE INDEX idx_inventory_movements_product ON inventory_movements(product_id);
CREATE INDEX idx_inventory_movements_date ON inventory_movements(movement_date);

CREATE INDEX idx_loyalty_transactions_customer ON loyalty_transactions(customer_id);
CREATE INDEX idx_loyalty_transactions_date ON loyalty_transactions(transaction_date);

-- =====================================================
-- PARTE 5: TRIGGERS E FUNÇÕES
-- =====================================================

-- Função para atualizar updated_at automaticamente
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Triggers para updated_at
CREATE TRIGGER update_salon_config_updated_at BEFORE UPDATE ON salon_config FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_customers_updated_at BEFORE UPDATE ON customers FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_employees_updated_at BEFORE UPDATE ON employees FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_services_updated_at BEFORE UPDATE ON services FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_products_updated_at BEFORE UPDATE ON products FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_appointments_updated_at BEFORE UPDATE ON appointments FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_financial_transactions_updated_at BEFORE UPDATE ON financial_transactions FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Função para calcular preço final do agendamento
CREATE OR REPLACE FUNCTION calculate_appointment_total()
RETURNS TRIGGER AS $$
BEGIN
    -- Calcular total baseado nos serviços
    SELECT COALESCE(SUM(price), 0) INTO NEW.total_price
    FROM appointment_services 
    WHERE appointment_id = NEW.id;
    
    -- Calcular preço final com desconto
    NEW.final_price = NEW.total_price - COALESCE(NEW.discount_amount, 0);
    
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Trigger para calcular totais do agendamento
CREATE TRIGGER calculate_appointment_total_trigger 
    BEFORE UPDATE ON appointments 
    FOR EACH ROW 
    EXECUTE FUNCTION calculate_appointment_total();

-- Função para atualizar estatísticas do cliente
CREATE OR REPLACE FUNCTION update_customer_stats()
RETURNS TRIGGER AS $$
BEGIN
    IF TG_OP = 'INSERT' OR TG_OP = 'UPDATE' THEN
        -- Atualizar estatísticas quando agendamento é concluído
        IF NEW.status = 'concluido' THEN
            UPDATE customers SET 
                total_visits = total_visits + 1,
                total_spent = total_spent + NEW.final_price,
                last_visit = NEW.appointment_date
            WHERE id = NEW.customer_id;
        END IF;
    END IF;
    
    RETURN COALESCE(NEW, OLD);
END;
$$ language 'plpgsql';

-- Trigger para atualizar estatísticas do cliente
CREATE TRIGGER update_customer_stats_trigger 
    AFTER INSERT OR UPDATE ON appointments 
    FOR EACH ROW 
    EXECUTE FUNCTION update_customer_stats();

-- Função para atualizar estoque
CREATE OR REPLACE FUNCTION update_product_stock()
RETURNS TRIGGER AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN
        -- Atualizar estoque baseado no tipo de movimentação
        IF NEW.type = 'entrada' THEN
            UPDATE products SET stock_quantity = stock_quantity + NEW.quantity WHERE id = NEW.product_id;
        ELSIF NEW.type = 'saida' THEN
            UPDATE products SET stock_quantity = stock_quantity - NEW.quantity WHERE id = NEW.product_id;
        ELSIF NEW.type = 'ajuste' THEN
            UPDATE products SET stock_quantity = NEW.quantity WHERE id = NEW.product_id;
        END IF;
    END IF;
    
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Trigger para atualizar estoque
CREATE TRIGGER update_product_stock_trigger 
    AFTER INSERT ON inventory_movements 
    FOR EACH ROW 
    EXECUTE FUNCTION update_product_stock();

-- =====================================================
-- PARTE 6: DADOS INICIAIS
-- =====================================================

-- Inserir configuração inicial do salão
INSERT INTO salon_config (name, address, phone, email) VALUES 
('Salão Beleza & Estilo', 'Rua das Flores, 123 - Centro', '(11) 99999-9999', 'contato@salaobeleza.com');

-- Inserir funcionários padrão
INSERT INTO employees (name, email, phone, position, hire_date, specialties) VALUES 
('Maria Silva', 'maria@salao.com', '(11) 98888-8888', 'Cabeleireira', CURRENT_DATE, ARRAY['corte', 'coloração', 'escova']),
('João Santos', 'joao@salao.com', '(11) 97777-7777', 'Barbeiro', CURRENT_DATE, ARRAY['corte masculino', 'barba', 'bigode']),
('Ana Costa', 'ana@salao.com', '(11) 96666-6666', 'Manicure', CURRENT_DATE, ARRAY['manicure', 'pedicure', 'nail art']);

-- Inserir serviços padrão
INSERT INTO services (name, description, category, price, duration_minutes) VALUES 
('Corte Feminino', 'Corte de cabelo feminino com lavagem', 'Cabelo', 50.00, 60),
('Corte Masculino', 'Corte de cabelo masculino', 'Cabelo', 30.00, 30),
('Escova', 'Escova modeladora', 'Cabelo', 40.00, 45),
('Coloração', 'Coloração completa do cabelo', 'Cabelo', 120.00, 120),
('Manicure', 'Manicure completa com esmaltação', 'Unhas', 25.00, 45),
('Pedicure', 'Pedicure completa com esmaltação', 'Unhas', 35.00, 60),
('Limpeza de Pele', 'Limpeza facial profunda', 'Estética', 80.00, 90),
('Massagem Relaxante', 'Massagem corporal relaxante', 'Bem-estar', 100.00, 60);

-- Inserir produtos padrão
INSERT INTO products (name, description, brand, category, price, cost, stock_quantity, min_stock_level) VALUES 
('Shampoo Hidratante', 'Shampoo para cabelos secos', 'L''Oréal', 'Cabelo', 45.00, 25.00, 20, 5),
('Condicionador Nutritivo', 'Condicionador para nutrição capilar', 'L''Oréal', 'Cabelo', 40.00, 22.00, 15, 5),
('Esmalte Vermelho', 'Esmalte vermelho clássico', 'Risqué', 'Unhas', 8.00, 4.00, 50, 10),
('Creme Hidratante Facial', 'Creme para hidratação facial', 'Nivea', 'Estética', 35.00, 18.00, 12, 3),
('Óleo para Massagem', 'Óleo relaxante para massagem', 'Natura', 'Bem-estar', 25.00, 12.00, 8, 2);

-- Inserir alguns clientes de exemplo
INSERT INTO customers (name, email, phone, birth_date) VALUES 
('Cliente Exemplo 1', 'cliente1@email.com', '(11) 95555-5555', '1990-05-15'),
('Cliente Exemplo 2', 'cliente2@email.com', '(11) 94444-4444', '1985-08-22'),
('Cliente Exemplo 3', 'cliente3@email.com', '(11) 93333-3333', '1992-12-10');

-- =====================================================
-- PARTE 7: POLÍTICAS DE SEGURANÇA (RLS)
-- =====================================================

-- Habilitar RLS nas tabelas principais
ALTER TABLE customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE employees ENABLE ROW LEVEL SECURITY;
ALTER TABLE appointments ENABLE ROW LEVEL SECURITY;
ALTER TABLE services ENABLE ROW LEVEL SECURITY;
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE financial_transactions ENABLE ROW LEVEL SECURITY;

-- Políticas básicas (permitir tudo para usuários autenticados)
CREATE POLICY "Permitir tudo para usuários autenticados" ON customers FOR ALL USING (auth.role() = 'authenticated');
CREATE POLICY "Permitir tudo para usuários autenticados" ON employees FOR ALL USING (auth.role() = 'authenticated');
CREATE POLICY "Permitir tudo para usuários autenticados" ON appointments FOR ALL USING (auth.role() = 'authenticated');
CREATE POLICY "Permitir tudo para usuários autenticados" ON services FOR ALL USING (auth.role() = 'authenticated');
CREATE POLICY "Permitir tudo para usuários autenticados" ON products FOR ALL USING (auth.role() = 'authenticated');
CREATE POLICY "Permitir tudo para usuários autenticados" ON financial_transactions FOR ALL USING (auth.role() = 'authenticated');

-- =====================================================
-- FINALIZAÇÃO
-- =====================================================

-- Atualizar estatísticas das tabelas
ANALYZE;

-- Mensagem de sucesso
SELECT 'Banco de dados recriado com sucesso! Todas as tabelas, índices, triggers e dados iniciais foram configurados.' AS status;