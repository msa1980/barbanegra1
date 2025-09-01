-- =====================================================
-- SCRIPT PARA CRIAR FUNCIONÁRIO ADMINISTRADOR
-- =====================================================
-- IMPORTANTE: Execute este script no SQL Editor do Supabase Dashboard
-- Vá em: Supabase Dashboard > SQL Editor > New Query

-- 1. Adicionar coluna password à tabela employees (se não existir)
ALTER TABLE employees 
ADD COLUMN IF NOT EXISTS password VARCHAR(255);

-- 2. Inserir funcionário administrador com senha
INSERT INTO employees (
    id,
    name,
    email,
    role,
    password,
    is_active,
    hire_date,
    created_at,
    updated_at
) VALUES (
    gen_random_uuid(),
    'Administrador',
    'thelo1980@gmail.com',
    'admin',
    'msa198320',
    true,
    CURRENT_DATE,
    NOW(),
    NOW()
)
ON CONFLICT (email) DO UPDATE SET
    password = EXCLUDED.password,
    updated_at = NOW();

-- 3. Verificar se o funcionário foi criado com sucesso
SELECT id, name, email, role, 
       CASE 
         WHEN password IS NOT NULL THEN 'SENHA DEFINIDA ✓' 
         ELSE 'SEM SENHA ✗' 
       END as password_status,
       is_active, hire_date
FROM employees 
WHERE email = 'thelo1980@gmail.com';

-- =====================================================
-- CREDENCIAIS CRIADAS:
-- =====================================================
-- Email: thelo1980@gmail.com
-- Senha: msa198320
-- Role: admin
-- Status: ativo
-- =====================================================