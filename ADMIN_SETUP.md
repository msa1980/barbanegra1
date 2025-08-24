# Configuração de Usuário Administrativo

## Problema Identificado

O botão de login administrativo não está funcionando porque **não existem usuários autenticados no Supabase Auth** correspondentes aos funcionários cadastrados na tabela `employees`.

## Solução

Para resolver este problema, você precisa criar um usuário administrativo no Supabase Auth. Siga os passos abaixo:

### Opção 1: Usar o Supabase Dashboard (Recomendado)

1. **Acesse o Supabase Dashboard**:
   - Vá para [https://supabase.com/dashboard](https://supabase.com/dashboard)
   - Faça login na sua conta
   - Selecione seu projeto

2. **Navegue para Authentication**:
   - No menu lateral, clique em "Authentication"
   - Clique em "Users"

3. **Criar novo usuário**:
   - Clique em "Add user"
   - Preencha os dados:
     - **Email**: `maria@salao.com` (deve corresponder a um email na tabela employees)
     - **Password**: `123456` (ou qualquer senha de sua escolha)
     - **Email Confirm**: Marque como confirmado
   - Clique em "Create user"

### Opção 2: Usar SQL Editor (Avançado)

Se preferir usar SQL, execute o script `create_admin_user.sql` (já corrigido) no SQL Editor do Supabase Dashboard:

1. Abra o Supabase Dashboard
2. Vá para "SQL Editor"
3. Cole o conteúdo do arquivo `create_admin_user.sql`
4. Execute o script

O script criará um usuário com:
- **Email**: thelo1980@gmail.com
- **Senha**: msa198320

**Nota**: O script foi corrigido para resolver o erro de tipo JSONB na coluna `identity_data`.

### Funcionários Disponíveis

Os seguintes funcionários estão cadastrados na tabela `employees`:

- **maria@salao.com** - Maria Silva (Cabeleireira)
- **joao@salao.com** - João Santos (Barbeiro)
- **ana@salao.com** - Ana Costa (Manicure)
- **t@gmail.com** - Marcelo (Cabeleireiro)
- **mani@gmail.com** - Simone (Manicure)

### Testando o Login

Após criar o usuário:

1. Acesse a página de login administrativo
2. Use as credenciais:
   - **Email**: `thelo1980@gmail.com`
   - **Senha**: `msa198320` (ou a senha que você definiu)
3. O sistema deve redirecionar para o dashboard administrativo

### Observações Importantes

- O sistema verifica se o email existe na tabela `employees` para determinar se é um administrador
- Usuários que existem apenas na tabela `customers` são redirecionados para a área pública
- O redirecionamento automático funciona através do `useEffect` no `AdminLogin.tsx`

### Próximos Passos

Para uma solução mais robusta, considere:

1. **Implementar um sistema de convites**: Permitir que administradores existentes convidem novos funcionários
2. **Sincronização automática**: Criar triggers que automaticamente criem usuários Auth quando funcionários são adicionados
3. **Interface de gerenciamento**: Adicionar uma tela para gerenciar usuários administrativos