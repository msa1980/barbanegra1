import { supabase } from '@/integrations/supabase/client';

export const setupEmployeePasswords = async () => {
  try {
    console.log('Verificando se a coluna password existe...');
    
    // Primeiro, vamos tentar adicionar a coluna password
    const { error: alterError } = await supabase.rpc('exec_sql', {
      sql_query: `
        -- Adicionar coluna password se não existir
        ALTER TABLE employees ADD COLUMN IF NOT EXISTS password VARCHAR(255);
        
        -- Criar função de hash simples
        CREATE OR REPLACE FUNCTION simple_hash(input_text TEXT)
        RETURNS TEXT AS $$
        BEGIN
          RETURN encode(digest(input_text || 'barbanegra_salt', 'md5'), 'hex');
        END;
        $$ LANGUAGE plpgsql;
        
        -- Definir senha padrão para funcionários sem senha
        UPDATE employees 
        SET password = simple_hash('senha123') 
        WHERE password IS NULL;
        
        -- Criar índice na coluna email
        CREATE INDEX IF NOT EXISTS idx_employees_email ON employees(email);
      `
    });
    
    if (alterError) {
      console.error('Erro ao executar SQL:', alterError);
      return false;
    }
    
    console.log('✅ Coluna password configurada com sucesso!');
    return true;
    
  } catch (error) {
    console.error('Erro ao configurar senhas:', error);
    return false;
  }
};

export const hashPassword = (password: string): string => {
  // Implementação simples de hash para browser
  const salt = 'barbanegra_salt';
  const textToHash = password + salt;
  
  let hash = 0;
  for (let i = 0; i < textToHash.length; i++) {
    const char = textToHash.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash; // Convert to 32bit integer
  }
  return Math.abs(hash).toString(16);
};