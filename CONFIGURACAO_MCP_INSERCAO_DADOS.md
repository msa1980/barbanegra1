# Configuração MCP para Inserção de Dados

## Problema Atual
O servidor MCP PostgreSQL está configurado em modo **read-only**, o que impede operações de INSERT, UPDATE e DELETE.

## Erro Encontrado
```
cannot execute INSERT in a read-only transaction
```

## Soluções Disponíveis

### 1. Usar Supabase Client Diretamente
Para inserções de dados, use o cliente Supabase na aplicação:

```typescript
// Em vez de MCP, use:
import { supabase } from '@/integrations/supabase/client'

const { data, error } = await supabase
  .from('employees')
  .insert({
    name: 'Nome do Funcionário',
    email: 'email@exemplo.com',
    position: 'Cargo',
    // outros campos...
  })
```

### 2. Configurar MCP com Permissões de Escrita
Para habilitar inserções via MCP, seria necessário:

1. **Modificar a configuração do servidor MCP**
2. **Usar uma conexão de banco com permissões de escrita**
3. **Configurar transações não read-only**

### 3. Usar DATABASE_URL para Operações Diretas
Com a DATABASE_URL configurada no .env, você pode:

```bash
# Conectar diretamente ao PostgreSQL
psql "postgresql://postgres.xgvgrmkvlibypfzgveab:Msa@198320.@aws-1-sa-east-1.pooler.supabase.com:6543/postgres?pgbouncer=true"
```

### 4. Scripts SQL Diretos
Para inserções em massa ou administrativas:

```sql
-- Exemplo de inserção
INSERT INTO employees (name, email, position, hire_date, is_active)
VALUES ('Nome', 'email@exemplo.com', 'Cargo', CURRENT_DATE, true);
```

## Recomendações

### Para Desenvolvimento
- **Use o cliente Supabase** para operações CRUD na aplicação
- **Use MCP apenas para consultas** (SELECT)
- **Use scripts SQL** para operações administrativas

### Para Produção
- **Mantenha MCP em read-only** por segurança
- **Use APIs da aplicação** para todas as inserções
- **Implemente validações** adequadas

## Exemplo Prático

### Inserir Funcionário via Supabase Client
```typescript
const handleEmployeeSubmit = async (employeeData: Employee) => {
  try {
    const { data, error } = await supabase
      .from('employees')
      .insert(employeeData)
      .select()
    
    if (error) throw error
    
    console.log('Funcionário criado:', data)
  } catch (error) {
    console.error('Erro ao criar funcionário:', error)
  }
}
```

### Consultar via MCP (Read-Only)
```sql
-- Isso funciona via MCP
SELECT id, name, position, email 
FROM employees 
WHERE is_active = true
ORDER BY name;
```

## Conclusão

O MCP atual é ideal para **consultas e análises**, enquanto as **inserções devem ser feitas via cliente Supabase** na aplicação. Isso garante:

- ✅ Segurança (MCP read-only)
- ✅ Validações adequadas
- ✅ Controle de acesso
- ✅ Logs de auditoria
- ✅ Tratamento de erros

## Status do Projeto

- ✅ MCP configurado para consultas
- ✅ DATABASE_URL adicionada
- ✅ Cliente Supabase funcionando
- ✅ Erro PGRST204 resolvido
- ✅ Inserções funcionando via aplicação