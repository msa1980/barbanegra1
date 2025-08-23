-- =====================================================
-- SCRIPT COMPLETO DE RESTAURAÇÃO DO BANCO DE DADOS
-- Sistema de Gestão de Salão de Beleza
-- =====================================================

-- Limpar dados existentes (se necessário)
DROP TABLE IF EXISTS loyalty_customers CASCADE;
DROP TABLE IF EXISTS rewards CASCADE;
DROP TABLE IF EXISTS loyalty_tiers CASCADE;
DROP TABLE IF EXISTS appointment_services CASCADE;
DROP TABLE IF EXISTS appointments CASCADE;
DROP TABLE IF EXISTS services CASCADE;
DROP TABLE IF EXISTS customers CASCADE;
DROP TABLE IF EXISTS employees CASCADE;
DROP TABLE IF EXISTS products CASCADE;
DROP TABLE IF EXISTS salon_config CASCADE;
DROP TABLE IF EXISTS salon_images CASCADE;

-- =====================================================
-- TABELA: salon_config
-- =====================================================
CREATE TABLE salon_config (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    salon_name VARCHAR(255) NOT NULL DEFAULT 'Meu Salão',
    address TEXT,
    phone VARCHAR(20),
    email VARCHAR(255),
    opening_hours JSONB DEFAULT '{
        "monday": {"open": "09:00", "close": "18:00", "closed": false},
        "tuesday": {"open": "09:00", "close": "18:00", "closed": false},
        "wednesday": {"open": "09:00", "close": "18:00", "closed": false},
        "thursday": {"open": "09:00", "close": "18:00", "closed": false},
        "friday": {"open": "09:00", "close": "18:00", "closed": false},
        "saturday": {"open": "09:00", "close": "16:00", "closed": false},
        "sunday": {"open": "10:00", "close": "14:00", "closed": true}
    }',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- =====================================================
-- TABELA: salon_images
-- =====================================================
CREATE TABLE salon_images (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    image_url TEXT NOT NULL,
    image_type VARCHAR(50) NOT NULL CHECK (image_type IN ('hero', 'gallery', 'service', 'team')),
    title VARCHAR(255),
    description TEXT,
    is_active BOOLEAN DEFAULT true,
    display_order INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- =====================================================
-- TABELA: employees
-- =====================================================
CREATE TABLE employees (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) UNIQUE,
    phone VARCHAR(20),
    role VARCHAR(100) DEFAULT 'Funcionário',
    specialties TEXT[],
    hire_date DATE DEFAULT CURRENT_DATE,
    salary DECIMAL(10,2),
    commission_rate DECIMAL(5,2) DEFAULT 0.00,
    is_active BOOLEAN DEFAULT true,
    working_hours JSONB DEFAULT '{
        "monday": {"start": "09:00", "end": "18:00", "available": true},
        "tuesday": {"start": "09:00", "end": "18:00", "available": true},
        "wednesday": {"start": "09:00", "end": "18:00", "available": true},
        "thursday": {"start": "09:00", "end": "18:00", "available": true},
        "friday": {"start": "09:00", "end": "18:00", "available": true},
        "saturday": {"start": "09:00", "end": "16:00", "available": true},
        "sunday": {"start": "10:00", "end": "14:00", "available": false}
    }',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- =====================================================
-- TABELA: customers
-- =====================================================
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
    last_visit DATE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- =====================================================
-- TABELA: services
-- =====================================================
CREATE TABLE services (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    description TEXT,
    price DECIMAL(10,2) NOT NULL,
    duration INTEGER NOT NULL, -- em minutos
    category VARCHAR(100),
    is_active BOOLEAN DEFAULT true,
    requires_products BOOLEAN DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- =====================================================
-- TABELA: products
-- =====================================================
CREATE TABLE products (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    description TEXT,
    brand VARCHAR(100),
    category VARCHAR(100),
    purchase_price DECIMAL(10,2),
    sale_price DECIMAL(10,2),
    stock_quantity INTEGER DEFAULT 0,
    min_stock_level INTEGER DEFAULT 5,
    barcode VARCHAR(50),
    supplier VARCHAR(255),
    expiry_date DATE,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- =====================================================
-- TABELA: appointments
-- =====================================================
CREATE TABLE appointments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    customer_id UUID REFERENCES customers(id) ON DELETE CASCADE,
    employee_id UUID REFERENCES employees(id) ON DELETE SET NULL,
    appointment_date DATE NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    status VARCHAR(50) DEFAULT 'agendado' CHECK (status IN ('agendado', 'confirmado', 'em_andamento', 'concluido', 'cancelado', 'nao_compareceu')),
    total_price DECIMAL(10,2) DEFAULT 0.00,
    payment_method VARCHAR(50),
    payment_status VARCHAR(50) DEFAULT 'pendente' CHECK (payment_status IN ('pendente', 'pago', 'parcial', 'cancelado')),
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- =====================================================
-- TABELA: appointment_services
-- =====================================================
CREATE TABLE appointment_services (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    appointment_id UUID REFERENCES appointments(id) ON DELETE CASCADE,
    service_id UUID REFERENCES services(id) ON DELETE CASCADE,
    price DECIMAL(10,2) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- =====================================================
-- TABELA: loyalty_tiers
-- =====================================================
CREATE TABLE loyalty_tiers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) NOT NULL,
    min_points INTEGER NOT NULL,
    max_points INTEGER,
    discount_percentage DECIMAL(5,2) DEFAULT 0.00,
    benefits TEXT[],
    color VARCHAR(7) DEFAULT '#6B7280',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- =====================================================
-- TABELA: loyalty_customers
-- =====================================================
CREATE TABLE loyalty_customers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    customer_id UUID REFERENCES customers(id) ON DELETE CASCADE,
    total_points INTEGER DEFAULT 0,
    redeemed_points INTEGER DEFAULT 0,
    tier_id UUID REFERENCES loyalty_tiers(id) ON DELETE SET NULL,
    joined_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    last_activity TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(customer_id)
);

-- =====================================================
-- TABELA: rewards
-- =====================================================
CREATE TABLE rewards (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    description TEXT,
    points_required INTEGER NOT NULL,
    reward_type VARCHAR(50) DEFAULT 'desconto' CHECK (reward_type IN ('desconto', 'servico_gratis', 'produto_gratis', 'upgrade')),
    reward_value DECIMAL(10,2),
    is_active BOOLEAN DEFAULT true,
    max_redemptions INTEGER,
    current_redemptions INTEGER DEFAULT 0,
    valid_until DATE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- =====================================================
-- INSERÇÃO DE DADOS INICIAIS
-- =====================================================

-- Configuração do salão
INSERT INTO salon_config (salon_name, address, phone, email) VALUES 
('Beauti Manage', 'Rua das Flores, 123 - Centro', '(11) 99999-9999', 'contato@beautimanage.com');

-- Funcionários
INSERT INTO employees (name, email, phone, role, specialties, salary, commission_rate) VALUES 
('Maria Silva', 'maria@beautimanage.com', '(11) 98888-8888', 'Cabeleireira Senior', ARRAY['corte', 'coloração', 'tratamentos'], 3500.00, 10.00),
('João Santos', 'joao@beautimanage.com', '(11) 97777-7777', 'Barbeiro', ARRAY['corte masculino', 'barba', 'bigode'], 2800.00, 8.00),
('Ana Costa', 'ana@beautimanage.com', '(11) 96666-6666', 'Esteticista', ARRAY['limpeza de pele', 'massagem', 'depilação'], 3000.00, 12.00),
('Carlos Oliveira', 'carlos@beautimanage.com', '(11) 95555-5555', 'Manicure/Pedicure', ARRAY['manicure', 'pedicure', 'nail art'], 2200.00, 15.00);

-- Clientes
INSERT INTO customers (name, email, phone, birth_date, total_spent, total_visits, last_visit) VALUES 
('Fernanda Lima', 'fernanda@email.com', '(11) 91111-1111', '1985-03-15', 450.00, 8, '2024-01-15'),
('Roberto Mendes', 'roberto@email.com', '(11) 92222-2222', '1978-07-22', 320.00, 5, '2024-01-10'),
('Juliana Rocha', 'juliana@email.com', '(11) 93333-3333', '1992-11-08', 680.00, 12, '2024-01-18'),
('Pedro Alves', 'pedro@email.com', '(11) 94444-4444', '1988-05-30', 280.00, 4, '2024-01-12'),
('Carla Souza', 'carla@email.com', '(11) 95555-5555', '1995-09-14', 520.00, 9, '2024-01-16'),
('Lucas Ferreira', 'lucas@email.com', '(11) 96666-6666', '1990-12-03', 180.00, 3, '2024-01-08'),
('Mariana Santos', 'mariana@email.com', '(11) 97777-7777', '1987-04-25', 750.00, 15, '2024-01-20'),
('Rafael Costa', 'rafael@email.com', '(11) 98888-8888', '1983-08-17', 390.00, 6, '2024-01-14');

-- Serviços
INSERT INTO services (name, description, price, duration, category) VALUES 
('Corte Feminino', 'Corte de cabelo feminino com lavagem e finalização', 80.00, 60, 'Cabelo'),
('Corte Masculino', 'Corte de cabelo masculino tradicional', 35.00, 30, 'Cabelo'),
('Coloração Completa', 'Coloração completa do cabelo com produtos premium', 150.00, 120, 'Cabelo'),
('Mechas', 'Aplicação de mechas com técnica profissional', 120.00, 90, 'Cabelo'),
('Escova Progressiva', 'Tratamento alisante com escova progressiva', 200.00, 180, 'Cabelo'),
('Hidratação', 'Tratamento hidratante para cabelos ressecados', 60.00, 45, 'Cabelo'),
('Manicure', 'Cuidados completos para as unhas das mãos', 25.00, 30, 'Unhas'),
('Pedicure', 'Cuidados completos para as unhas dos pés', 30.00, 40, 'Unhas'),
('Nail Art', 'Decoração artística das unhas', 15.00, 20, 'Unhas'),
('Limpeza de Pele', 'Limpeza profunda da pele facial', 80.00, 60, 'Estética'),
('Massagem Relaxante', 'Massagem corporal para relaxamento', 100.00, 60, 'Estética'),
('Depilação Pernas', 'Depilação completa das pernas', 45.00, 45, 'Estética'),
('Depilação Axilas', 'Depilação das axilas', 20.00, 15, 'Estética'),
('Sobrancelha', 'Design e modelagem de sobrancelhas', 25.00, 20, 'Estética');

-- Produtos
INSERT INTO products (name, brand, category, purchase_price, sale_price, stock_quantity, min_stock_level) VALUES 
('Shampoo Hidratante 500ml', 'L\'Oréal', 'Cabelo', 25.00, 45.00, 50, 10),
('Condicionador Reparador 500ml', 'L\'Oréal', 'Cabelo', 28.00, 50.00, 45, 10),
('Máscara de Tratamento 250ml', 'Kerastase', 'Cabelo', 45.00, 80.00, 30, 5),
('Tinta para Cabelo', 'Wella', 'Cabelo', 15.00, 35.00, 100, 20),
('Água Oxigenada 20vol', 'Wella', 'Cabelo', 8.00, 18.00, 80, 15),
('Esmalte Vermelho', 'Risqué', 'Unhas', 3.00, 8.00, 200, 30),
('Esmalte Rosa', 'Risqué', 'Unhas', 3.00, 8.00, 180, 30),
('Base para Unhas', 'Risqué', 'Unhas', 4.00, 10.00, 150, 25),
('Removedor de Esmalte', 'Risqué', 'Unhas', 2.50, 6.00, 100, 20),
('Creme Hidratante Facial', 'Nivea', 'Estética', 12.00, 25.00, 60, 10),
('Protetor Solar FPS 60', 'Nivea', 'Estética', 18.00, 35.00, 40, 8),
('Cera Depilatória', 'Depil Bella', 'Estética', 8.00, 20.00, 70, 15);

-- Níveis de Fidelidade
INSERT INTO loyalty_tiers (name, min_points, max_points, discount_percentage, benefits, color) VALUES 
('Bronze', 0, 499, 5.00, ARRAY['5% de desconto', 'Lembrete de aniversário'], '#CD7F32'),
('Prata', 500, 999, 10.00, ARRAY['10% de desconto', 'Agendamento prioritário', 'Brinde no aniversário'], '#C0C0C0'),
('Ouro', 1000, 1999, 15.00, ARRAY['15% de desconto', 'Agendamento prioritário', 'Serviço gratuito no aniversário', 'Acesso a promoções exclusivas'], '#FFD700'),
('Platina', 2000, NULL, 20.00, ARRAY['20% de desconto', 'Agendamento VIP', 'Serviços gratuitos', 'Produtos exclusivos', 'Atendimento personalizado'], '#E5E4E2');

-- Clientes no Programa de Fidelidade
INSERT INTO loyalty_customers (customer_id, total_points, redeemed_points, tier_id) 
SELECT 
    c.id,
    FLOOR(c.total_spent)::INTEGER,
    CASE 
        WHEN c.total_spent > 500 THEN FLOOR(c.total_spent * 0.1)::INTEGER
        ELSE 0
    END,
    CASE 
        WHEN c.total_spent >= 2000 THEN (SELECT id FROM loyalty_tiers WHERE name = 'Platina')
        WHEN c.total_spent >= 1000 THEN (SELECT id FROM loyalty_tiers WHERE name = 'Ouro')
        WHEN c.total_spent >= 500 THEN (SELECT id FROM loyalty_tiers WHERE name = 'Prata')
        ELSE (SELECT id FROM loyalty_tiers WHERE name = 'Bronze')
    END
FROM customers c;

-- Recompensas
INSERT INTO rewards (name, description, points_required, reward_type, reward_value, max_redemptions) VALUES 
('Desconto 10%', 'Desconto de 10% em qualquer serviço', 100, 'desconto', 10.00, NULL),
('Desconto 20%', 'Desconto de 20% em qualquer serviço', 200, 'desconto', 20.00, NULL),
('Manicure Grátis', 'Uma sessão de manicure gratuita', 150, 'servico_gratis', 25.00, 50),
('Hidratação Grátis', 'Uma sessão de hidratação capilar gratuita', 300, 'servico_gratis', 60.00, 30),
('Upgrade para Corte Premium', 'Upgrade gratuito para corte premium', 250, 'upgrade', 30.00, 20),
('Kit de Produtos Capilares', 'Kit com shampoo e condicionador', 400, 'produto_gratis', 95.00, 15),
('Desconto 30%', 'Desconto de 30% em qualquer serviço (apenas Ouro/Platina)', 500, 'desconto', 30.00, NULL),
('Limpeza de Pele Grátis', 'Uma sessão de limpeza de pele gratuita', 450, 'servico_gratis', 80.00, 25);

-- Agendamentos de exemplo
INSERT INTO appointments (customer_id, employee_id, appointment_date, start_time, end_time, status, total_price, payment_method, payment_status) 
SELECT 
    (SELECT id FROM customers ORDER BY RANDOM() LIMIT 1),
    (SELECT id FROM employees ORDER BY RANDOM() LIMIT 1),
    CURRENT_DATE + (RANDOM() * 30)::INTEGER,
    ('09:00'::TIME + (RANDOM() * INTERVAL '8 hours')),
    ('10:00'::TIME + (RANDOM() * INTERVAL '8 hours')),
    CASE (RANDOM() * 5)::INTEGER
        WHEN 0 THEN 'agendado'
        WHEN 1 THEN 'confirmado'
        WHEN 2 THEN 'concluido'
        WHEN 3 THEN 'em_andamento'
        ELSE 'agendado'
    END,
    50.00 + (RANDOM() * 200)::DECIMAL(10,2),
    CASE (RANDOM() * 3)::INTEGER
        WHEN 0 THEN 'dinheiro'
        WHEN 1 THEN 'cartao'
        ELSE 'pix'
    END,
    CASE (RANDOM() * 2)::INTEGER
        WHEN 0 THEN 'pago'
        ELSE 'pendente'
    END
FROM generate_series(1, 20);

-- Serviços dos agendamentos
INSERT INTO appointment_services (appointment_id, service_id, price)
SELECT 
    a.id,
    (SELECT id FROM services ORDER BY RANDOM() LIMIT 1),
    (SELECT price FROM services ORDER BY RANDOM() LIMIT 1)
FROM appointments a;

-- =====================================================
-- FUNÇÕES E TRIGGERS
-- =====================================================

-- Função para atualizar updated_at automaticamente
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Triggers para atualizar updated_at
CREATE TRIGGER update_salon_config_updated_at BEFORE UPDATE ON salon_config FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_salon_images_updated_at BEFORE UPDATE ON salon_images FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_employees_updated_at BEFORE UPDATE ON employees FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_customers_updated_at BEFORE UPDATE ON customers FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_services_updated_at BEFORE UPDATE ON services FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_products_updated_at BEFORE UPDATE ON products FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_appointments_updated_at BEFORE UPDATE ON appointments FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_loyalty_tiers_updated_at BEFORE UPDATE ON loyalty_tiers FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_loyalty_customers_updated_at BEFORE UPDATE ON loyalty_customers FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_rewards_updated_at BEFORE UPDATE ON rewards FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- =====================================================
-- POLÍTICAS RLS (Row Level Security)
-- =====================================================

-- Habilitar RLS nas tabelas principais
ALTER TABLE salon_config ENABLE ROW LEVEL SECURITY;
ALTER TABLE salon_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE employees ENABLE ROW LEVEL SECURITY;
ALTER TABLE customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE services ENABLE ROW LEVEL SECURITY;
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE appointments ENABLE ROW LEVEL SECURITY;
ALTER TABLE appointment_services ENABLE ROW LEVEL SECURITY;
ALTER TABLE loyalty_tiers ENABLE ROW LEVEL SECURITY;
ALTER TABLE loyalty_customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE rewards ENABLE ROW LEVEL SECURITY;

-- Políticas para permitir acesso público (ajuste conforme necessário)
CREATE POLICY "Allow public access" ON salon_config FOR ALL USING (true);
CREATE POLICY "Allow public access" ON salon_images FOR ALL USING (true);
CREATE POLICY "Allow public access" ON employees FOR ALL USING (true);
CREATE POLICY "Allow public access" ON customers FOR ALL USING (true);
CREATE POLICY "Allow public access" ON services FOR ALL USING (true);
CREATE POLICY "Allow public access" ON products FOR ALL USING (true);
CREATE POLICY "Allow public access" ON appointments FOR ALL USING (true);
CREATE POLICY "Allow public access" ON appointment_services FOR ALL USING (true);
CREATE POLICY "Allow public access" ON loyalty_tiers FOR ALL USING (true);
CREATE POLICY "Allow public access" ON loyalty_customers FOR ALL USING (true);
CREATE POLICY "Allow public access" ON rewards FOR ALL USING (true);

-- =====================================================
-- ÍNDICES PARA PERFORMANCE
-- =====================================================

CREATE INDEX idx_customers_email ON customers(email);
CREATE INDEX idx_customers_phone ON customers(phone);
CREATE INDEX idx_employees_email ON employees(email);
CREATE INDEX idx_appointments_date ON appointments(appointment_date);
CREATE INDEX idx_appointments_customer ON appointments(customer_id);
CREATE INDEX idx_appointments_employee ON appointments(employee_id);
CREATE INDEX idx_appointments_status ON appointments(status);
CREATE INDEX idx_loyalty_customers_customer_id ON loyalty_customers(customer_id);
CREATE INDEX idx_loyalty_customers_tier ON loyalty_customers(tier_id);
CREATE INDEX idx_products_category ON products(category);
CREATE INDEX idx_services_category ON services(category);
CREATE INDEX idx_services_active ON services(is_active);

-- =====================================================
-- VIEWS ÚTEIS
-- =====================================================

-- View para relatório de clientes com fidelidade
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
    lt.name as tier_name,
    lt.discount_percentage
FROM customers c
LEFT JOIN loyalty_customers lc ON c.id = lc.customer_id
LEFT JOIN loyalty_tiers lt ON lc.tier_id = lt.id;

-- View para agendamentos com detalhes
CREATE VIEW appointment_details AS
SELECT 
    a.id,
    a.appointment_date,
    a.start_time,
    a.end_time,
    a.status,
    a.total_price,
    a.payment_method,
    a.payment_status,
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
         a.total_price, a.payment_method, a.payment_status, 
         c.name, c.phone, e.name;

-- =====================================================
-- SCRIPT CONCLUÍDO
-- =====================================================

-- Verificar se tudo foi criado corretamente
SELECT 'Configuração do salão' as tabela, COUNT(*) as registros FROM salon_config
UNION ALL
SELECT 'Funcionários', COUNT(*) FROM employees
UNION ALL
SELECT 'Clientes', COUNT(*) FROM customers
UNION ALL
SELECT 'Serviços', COUNT(*) FROM services
UNION ALL
SELECT 'Produtos', COUNT(*) FROM products
UNION ALL
SELECT 'Níveis de Fidelidade', COUNT(*) FROM loyalty_tiers
UNION ALL
SELECT 'Clientes Fidelidade', COUNT(*) FROM loyalty_customers
UNION ALL
SELECT 'Recompensas', COUNT(*) FROM rewards
UNION ALL
SELECT 'Agendamentos', COUNT(*) FROM appointments;

-- Mensagem final
SELECT 'BANCO DE DADOS RESTAURADO COM SUCESSO!' as status;