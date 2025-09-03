-- Script para criar usuário administrador completo
-- Este script criará um admin que pode acessar o sistema

-- 1. Verificar se já existe um admin
SELECT 
  'VERIFICAÇÃO INICIAL' as etapa,
  COUNT(*) as total_admins
FROM employees 
WHERE position ILIKE '%admin%' OR email = 'admin@barbanegra.com';

-- 2. Criar função de hash do frontend (se não existir)
CREATE OR REPLACE FUNCTION frontend_hash(password_text TEXT)
RETURNS TEXT AS $$
DECLARE
  salt_text TEXT := 'barbanegra_salt';
  text_to_hash TEXT := password_text || salt_text;
  hash_value BIGINT := 0;
  char_code INTEGER;
  i INTEGER;
BEGIN
  -- Replicar o algoritmo JavaScript do frontend
  FOR i IN 1..length(text_to_hash) LOOP
    char_code := ascii(substring(text_to_hash from i for 1));
    hash_value := ((hash_value << 5) - hash_value) + char_code;
    hash_value := hash_value & 2147483647; -- Simular 32bit integer
  END LOOP;
  
  -- Converter para hexadecimal (valor absoluto)
  RETURN to_hex(abs(hash_value));
END;
$$ LANGUAGE plpgsql;

-- 3. Remover admin existente se houver problema
DELETE FROM employees WHERE email = 'admin@barbanegra.com';

-- 4. Criar novo usuário administrador
INSERT INTO employees (
  name,
  email,
  position,
  phone,
  hire_date,
  salary,
  commission_rate,
  is_active,
  password,
  created_at,
  updated_at
) VALUES (
  'Administrador Sistema',
  'admin@barbanegra.com',
  'Administrador',
  '(11) 99999-0000',
  CURRENT_DATE,
  8000.00,
  0.00,
  true,
  frontend_hash('admin123'),
  NOW(),
  NOW()
);

-- 5. Também criar/atualizar o usuário thelo1980@gmail.com
INSERT INTO employees (
  name,
  email,
  position,
  phone,
  hire_date,
  salary,
  commission_rate,
  is_active,
  password,
  created_at,
  updated_at
) VALUES (
  'Thelo Admin',
  'thelo1980@gmail.com',
  'Administrador',
  '(11) 99999-9999',
  CURRENT_DATE,
  5000.00,
  0.10,
  true,
  frontend_hash('msa198320'),
  NOW(),
  NOW()
)
ON CONFLICT (email) DO UPDATE SET
  password = frontend_hash('msa198320'),
  is_active = true,
  position = 'Administrador',
  updated_at = NOW();

-- 6. Verificação final dos admins criados
SELECT 
  'ADMINS CRIADOS' as etapa,
  name,
  email,
  position,
  is_active,
  CASE 
    WHEN email = 'admin@barbanegra.com' THEN 'Senha: admin123'
    WHEN email = 'thelo1980@gmail.com' THEN 'Senha: msa198320'
    ELSE 'Senha não definida'
  END as credenciais
FROM employees 
WHERE position ILIKE '%admin%' 
ORDER BY created_at DESC;

-- 7. Testar hashes gerados
SELECT 
  'TESTE DE HASHES' as etapa,
  'admin@barbanegra.com' as email,
  'admin123' as senha,
  frontend_hash('admin123') as hash_gerado;

SELECT 
  'TESTE DE HASHES' as etapa,
  'thelo1980@gmail.com' as email,
  'msa198320' as senha,
  frontend_hash('msa198320') as hash_gerado;

/*
INSTRUÇÕES DE USO:
1. Execute este script no Supabase SQL Editor
2. Dois usuários administradores serão criados:
   - admin@barbanegra.com / admin123
   - thelo1980@gmail.com / msa198320
3. Teste o login no admin-login com qualquer uma das credenciais
4. Ambos têm permissões de administrador
5. Se ainda não funcionar, verifique se a página admin-login está usando a mesma lógica de hash
*/