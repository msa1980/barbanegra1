-- =====================================================
-- BEAUTI MANAGE - ESQUEMA COMPLETO DO BANCO DE DADOS
-- =====================================================
-- Este arquivo contém o SQL completo para recriar todo o banco de dados
-- do sistema Beauti Manage, incluindo todas as tabelas, dados iniciais,
-- índices, triggers e políticas de segurança.

-- Limpar dados existentes (cuidado: isso apaga tudo!)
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
-- CRIAÇÃO DAS TABELAS
-- =====================================================

-- Tabela de configuração do salão
CREATE TABLE salon_config (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  salon_name VARCHAR(255) NOT NULL DEFAULT 'Beauti Manage',
  address TEXT,
  phone VARCHAR(20),
  email VARCHAR(255),
  website VARCHAR(255),
  instagram VARCHAR(100),
  facebook VARCHAR(100),
  logo_url TEXT,
  opening_hours JSONB DEFAULT '{
    "monday": {"open": "09:00", "close": "18:00", "closed": false},
    "tuesday": {"open": "09:00", "close": "18:00", "closed": false},
    "wednesday": {"open": "09:00", "close": "18:00", "closed": false},
    "thursday": {"open": "09:00", "close": "18:00", "closed": false},
    "friday": {"open": "09:00", "close": "18:00", "closed": false},
    "saturday": {"open": "09:00", "close": "16:00", "closed": false},
    "sunday": {"open": "10:00", "close": "14:00", "closed": true}
  }',
  timezone VARCHAR(50) DEFAULT 'America/Sao_Paulo',
  currency VARCHAR(3) DEFAULT 'BRL',
  tax_rate DECIMAL(5,2) DEFAULT 0.00,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tabela de imagens do salão
CREATE TABLE salon_images (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  salon_config_id UUID REFERENCES salon_config(id) ON DELETE CASCADE,
  image_url TEXT NOT NULL,
  image_type VARCHAR(50) DEFAULT 'gallery', -- 'logo', 'gallery', 'banner'
  alt_text TEXT,
  display_order INTEGER DEFAULT 0,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tabela de funcionários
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
  avatar_url TEXT,
  bio TEXT,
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

-- Tabela de clientes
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
  avatar_url TEXT,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tabela de serviços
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
  preparation_time INTEGER DEFAULT 0, -- tempo de preparação em minutos
  cleanup_time INTEGER DEFAULT 0, -- tempo de limpeza em minutos
  max_advance_booking INTEGER DEFAULT 30, -- máximo de dias para agendamento antecipado
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tabela de produtos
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
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tabela de agendamentos
CREATE TABLE appointments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id UUID REFERENCES customers(id) ON DELETE CASCADE,
  employee_id UUID REFERENCES employees(id) ON DELETE SET NULL,
  appointment_date DATE NOT NULL,
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  status VARCHAR(20) DEFAULT 'agendado' CHECK (status IN ('agendado', 'confirmado', 'em_andamento', 'concluido', 'cancelado', 'nao_compareceu')),
  total_price DECIMAL(10,2) DEFAULT 0.00,
  discount_amount DECIMAL(10,2) DEFAULT 0.00,
  final_price DECIMAL(10,2) DEFAULT 0.00,
  payment_status VARCHAR(20) DEFAULT 'pendente' CHECK (payment_status IN ('pendente', 'pago', 'parcial', 'cancelado')),
  payment_method VARCHAR(50),
  notes TEXT,
  reminder_sent BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tabela de serviços do agendamento
CREATE TABLE appointment_services (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  appointment_id UUID REFERENCES appointments(id) ON DELETE CASCADE,
  service_id UUID REFERENCES services(id) ON DELETE CASCADE,
  employee_id UUID REFERENCES employees(id) ON DELETE SET NULL,
  price DECIMAL(10,2) NOT NULL,
  duration INTEGER NOT NULL,
  start_time TIME,
  end_time TIME,
  status VARCHAR(20) DEFAULT 'agendado' CHECK (status IN ('agendado', 'em_andamento', 'concluido', 'cancelado')),
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tabela de níveis de fidelidade
CREATE TABLE loyalty_tiers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(100) NOT NULL,
  min_points INTEGER NOT NULL,
  max_points INTEGER,
  discount_percentage DECIMAL(5,2) DEFAULT 0.00,
  benefits TEXT[],
  color VARCHAR(7) DEFAULT '#6B7280',
  icon VARCHAR(50),
  description TEXT,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tabela de clientes no programa de fidelidade
CREATE TABLE loyalty_customers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id UUID REFERENCES customers(id) ON DELETE CASCADE,
  total_points INTEGER DEFAULT 0,
  redeemed_points INTEGER DEFAULT 0,
  tier_id UUID REFERENCES loyalty_tiers(id) ON DELETE SET NULL,
  joined_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  last_activity TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  birthday_reward_claimed_year INTEGER,
  referral_code VARCHAR(20) UNIQUE,
  referred_by UUID REFERENCES loyalty_customers(id) ON DELETE SET NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(customer_id)
);

-- Tabela de recompensas
CREATE TABLE rewards (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(255) NOT NULL,
  description TEXT,
  points_required INTEGER NOT NULL,
  reward_type VARCHAR(50) DEFAULT 'desconto' CHECK (reward_type IN ('desconto', 'servico_gratis', 'produto_gratis', 'upgrade', 'cashback')),
  reward_value DECIMAL(10,2),
  is_active BOOLEAN DEFAULT true,
  max_redemptions INTEGER,
  current_redemptions INTEGER DEFAULT 0,
  valid_from DATE DEFAULT CURRENT_DATE,
  valid_until DATE,
  applicable_services UUID[], -- IDs dos serviços aplicáveis
  applicable_products UUID[], -- IDs dos produtos aplicáveis
  min_purchase_amount DECIMAL(10,2) DEFAULT 0.00,
  image_url TEXT,
  terms_conditions TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tabela de resgates de recompensas
CREATE TABLE reward_redemptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  loyalty_customer_id UUID REFERENCES loyalty_customers(id) ON DELETE CASCADE,
  reward_id UUID REFERENCES rewards(id) ON DELETE CASCADE,
  appointment_id UUID REFERENCES appointments(id) ON DELETE SET NULL,
  points_used INTEGER NOT NULL,
  discount_applied DECIMAL(10,2) DEFAULT 0.00,
  status VARCHAR(20) DEFAULT 'ativo' CHECK (status IN ('ativo', 'usado', 'expirado', 'cancelado')),
  expires_at TIMESTAMP WITH TIME ZONE,
  used_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- =====================================================
-- INSERÇÃO DE DADOS INICIAIS
-- =====================================================

-- Configuração do salão
INSERT INTO salon_config (salon_name, address, phone, email, website, instagram) VALUES (
  'Beauti Manage',
  'Rua das Flores, 123 - Centro, São Paulo - SP, 01234-567',
  '(11) 99999-9999',
  'contato@beautimanage.com',
  'https://beautimanage.com',
  '@beautimanage'
);

-- Funcionários
INSERT INTO employees (name, email, phone, role, specialties, salary, commission_rate, bio) VALUES 
(
  'Maria Silva',
  'maria@beautimanage.com',
  '(11) 98888-8888',
  'Cabeleireira Senior',
  ARRAY['corte', 'coloração', 'tratamentos', 'penteados'],
  3500.00,
  10.00,
  'Especialista em coloração com mais de 8 anos de experiência. Apaixonada por transformações capilares.'
),
(
  'João Santos',
  'joao@beautimanage.com',
  '(11) 97777-7777',
  'Barbeiro',
  ARRAY['corte masculino', 'barba', 'bigode', 'sobrancelha'],
  2800.00,
  8.00,
  'Barbeiro tradicional com técnicas modernas. Especialista em cortes clássicos e contemporâneos.'
),
(
  'Ana Costa',
  'ana@beautimanage.com',
  '(11) 96666-6666',
  'Manicure e Pedicure',
  ARRAY['manicure', 'pedicure', 'nail art', 'alongamento'],
  2200.00,
  12.00,
  'Especialista em nail art e cuidados com as unhas. Sempre atualizada com as últimas tendências.'
);

-- Clientes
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
('Shampoo Hidratante', 'Shampoo para cabelos ressecados', 'L\'Oréal', 'Cabelo', 45.00, 25.00, 20, 5),
('Condicionador Nutritivo', 'Condicionador para nutrição capilar', 'L\'Oréal', 'Cabelo', 50.00, 28.00, 18, 5),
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

-- =====================================================
-- TRIGGERS PARA UPDATED_AT
-- =====================================================

-- Função para atualizar updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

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

-- =====================================================
-- COMENTÁRIOS FINAIS
-- =====================================================

-- Este esquema inclui:
-- ✅ Todas as tabelas principais do sistema
-- ✅ Dados iniciais completos
-- ✅ Índices para performance
-- ✅ Triggers para updated_at
-- ✅ Funções úteis para programa de fidelidade
-- ✅ Políticas de segurança básicas
-- ✅ Views para relatórios
-- ✅ Relacionamentos e constraints
-- ✅ Tipos de dados apropriados
-- ✅ Valores padrão sensatos

-- Para executar este script:
-- 1. Conecte-se ao seu banco PostgreSQL/Supabase
-- 2. Execute este arquivo SQL completo
-- 3. Verifique se todas as tabelas foram criadas
-- 4. Teste as funcionalidades básicas

-- Versão: 1.0
-- Data: Janeiro 2025
-- Sistema: Beauti Manage