-- Criar tabela de pagamentos para controle de mensalidades
CREATE TABLE IF NOT EXISTS payments (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  stripe_session_id TEXT,
  stripe_payment_intent_id TEXT,
  amount INTEGER NOT NULL, -- valor em centavos
  currency TEXT DEFAULT 'brl',
  status TEXT NOT NULL DEFAULT 'pending', -- pending, paid, failed, expired
  payment_date TIMESTAMP WITH TIME ZONE,
  expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Índices para melhor performance
CREATE INDEX IF NOT EXISTS idx_payments_user_id ON payments(user_id);
CREATE INDEX IF NOT EXISTS idx_payments_status ON payments(status);
CREATE INDEX IF NOT EXISTS idx_payments_expires_at ON payments(expires_at);

-- RLS (Row Level Security)
ALTER TABLE payments ENABLE ROW LEVEL SECURITY;

-- Política para usuários verem apenas seus próprios pagamentos
CREATE POLICY "Users can view own payments" ON payments
  FOR SELECT USING (auth.uid() = user_id);

-- Política para inserir pagamentos (apenas o próprio usuário)
CREATE POLICY "Users can insert own payments" ON payments
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Política para atualizar pagamentos (apenas o próprio usuário)
CREATE POLICY "Users can update own payments" ON payments
  FOR UPDATE USING (auth.uid() = user_id);

-- Função para verificar se o pagamento está válido
CREATE OR REPLACE FUNCTION check_payment_status(user_uuid UUID)
RETURNS BOOLEAN AS $$
DECLARE
  latest_payment payments%ROWTYPE;
BEGIN
  -- Buscar o pagamento mais recente do usuário
  SELECT * INTO latest_payment
  FROM payments
  WHERE user_id = user_uuid
    AND status = 'paid'
  ORDER BY payment_date DESC
  LIMIT 1;
  
  -- Se não há pagamento, retorna false
  IF latest_payment.id IS NULL THEN
    RETURN FALSE;
  END IF;
  
  -- Verificar se o pagamento não está vencido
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
  -- Calcular data de expiração (30 dias por mês)
  expiry_date := NOW() + (months || ' months')::INTERVAL;
  
  -- Inserir novo registro de pagamento
  INSERT INTO payments (user_id, amount, expires_at, status)
  VALUES (user_uuid, 5000, expiry_date, 'pending')
  RETURNING id INTO new_payment_id;
  
  RETURN new_payment_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Inserir um pagamento inicial para teste (opcional)
-- INSERT INTO payments (user_id, amount, status, payment_date, expires_at)
-- VALUES (
--   (SELECT id FROM auth.users WHERE email = 'admin@exemplo.com' LIMIT 1),
--   5000,
--   'paid',
--   NOW(),
--   NOW() + INTERVAL '30 days'
-- );

COMMIT;