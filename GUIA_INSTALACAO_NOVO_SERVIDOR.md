# 🚀 Guia Completo de Instalação em Novo Servidor

## 📋 Pré-requisitos

- [ ] Conta no Supabase
- [ ] Conta no Mercado Pago (para pagamentos)
- [ ] Node.js 18+ instalado
- [ ] Git instalado
- [ ] Editor de código (VS Code recomendado)

## 🎯 Passo a Passo Completo

### 1. 🗂️ Clonar o Projeto

```bash
git clone https://github.com/msa1980/barbanegra.git
cd barbanegra
npm install
```

### 2. 🏗️ Criar Nova Instância Supabase

1. Acesse [supabase.com](https://supabase.com)
2. Clique em "New Project"
3. Escolha sua organização
4. Configure:
   - **Name**: `beauti-manage-novo` (ou nome desejado)
   - **Database Password**: Anote a senha!
   - **Region**: Escolha a mais próxima
5. Clique em "Create new project"
6. Aguarde a criação (2-3 minutos)

### 3. 📝 Obter Credenciais do Supabase

No painel do Supabase, vá em **Settings > API**:

- **Project URL**: `https://[seu-project-id].supabase.co`
- **Project ID**: `[seu-project-id]`
- **anon/public key**: `eyJ...` (chave longa)

### 4. ⚙️ Configurar Arquivo .env

Crie/edite o arquivo `.env` na raiz do projeto:

```bash
# Supabase Configuration
VITE_SUPABASE_PROJECT_ID=seu_novo_project_id
VITE_SUPABASE_PUBLISHABLE_KEY=sua_nova_anon_key_aqui
VITE_SUPABASE_URL=https://seu_novo_project_id.supabase.co

# Environment
NODE_ENV=production

# Site Configuration
VITE_SITE_URL=https://barbanegra.saloes.online

# Mercado Pago Configuration (opcional por enquanto)
REACT_APP_MERCADOPAGO_ACCESS_TOKEN=
VITE_MERCADOPAGO_ACCESS_TOKEN=
```

> **🎯 Configuração:** O sistema está configurado especificamente para o domínio barbanegra.saloes.online em produção.

### 5. 🗄️ Configurar Banco de Dados

#### Opção A: Via SQL Editor (Recomendado)

1. No Supabase, vá em **SQL Editor**
2. Clique em "New query"
3. Copie todo o conteúdo do arquivo `complete_database_schema_with_monthly_fees.sql`
4. Cole no editor e clique em "Run"
5. Aguarde a execução (pode demorar 1-2 minutos)

#### Opção B: Via Arquivo Local

```bash
# Se tiver supabase CLI instalado
npx supabase db push
```

### 6. 🔐 Verificar Configurações de Segurança

No Supabase, vá em **Authentication > Settings**:

1. **Site URL**: `http://localhost:5173` (desenvolvimento)
2. **Redirect URLs**: Adicione:
   - `http://localhost:5173/**`
   - `https://seu-dominio.com/**` (produção)

### 7. 📁 Verificar Storage

No Supabase, vá em **Storage**:

- Deve ter 4 buckets criados:
  - `salon-images`
  - `employee-avatars`
  - `service-images`
  - `product-images`

Se não existirem, execute novamente o SQL ou crie manualmente.

### 8. 🧪 Testar Aplicação Localmente

```bash
npm run dev
```

Acesse `http://localhost:5173` e verifique:

- [ ] Página carrega sem erros
- [ ] Consegue fazer login/cadastro
- [ ] Dados aparecem corretamente
- [ ] Upload de imagens funciona

### 9. 💳 Configurar Mercado Pago (Opcional)

#### 9.1 Obter Credenciais

1. Acesse [developers.mercadopago.com](https://developers.mercadopago.com)
2. Vá em "Suas integrações"
3. Crie nova aplicação ou use existente
4. Copie o **Access Token** (teste ou produção)

#### 9.2 Atualizar .env

```bash
REACT_APP_MERCADOPAGO_ACCESS_TOKEN=seu_access_token_aqui
```

#### 9.3 Configurar Webhooks

Edite os arquivos:
- `api/mercadopago-webhook.js`
- `webhook-server.cjs`

Substitua as URLs antigas pelas novas.

### 10. 🌐 Deploy em Produção

#### Opção A: Vercel (Recomendado)

1. Instale Vercel CLI: `npm i -g vercel`
2. Execute: `vercel`
3. Configure as variáveis de ambiente:
   - `VITE_SUPABASE_PROJECT_ID`
   - `VITE_SUPABASE_PUBLISHABLE_KEY`
   - `VITE_SUPABASE_URL`
   - `REACT_APP_MERCADOPAGO_ACCESS_TOKEN`

#### Opção B: Netlify

1. Conecte seu repositório
2. Configure build command: `npm run build`
3. Configure publish directory: `dist`
4. Adicione variáveis de ambiente

### 11. ✅ Verificação Final

#### Desenvolvimento
- [ ] `npm run dev` funciona
- [ ] Login/cadastro funciona
- [ ] CRUD de clientes funciona
- [ ] CRUD de funcionários funciona
- [ ] CRUD de serviços funciona
- [ ] Agendamentos funcionam
- [ ] Upload de imagens funciona
- [ ] Sistema de mensalidade funciona

#### Produção
- [ ] Site carrega na URL de produção
- [ ] Todas as funcionalidades funcionam
- [ ] Webhooks do Mercado Pago funcionam
- [ ] Pagamentos são processados
- [ ] Emails são enviados (se configurado)

## 🚨 Problemas Comuns

### Erro: "Invalid API key"
- Verifique se as chaves no `.env` estão corretas
- Confirme se não há espaços extras

### Erro: "Table doesn't exist"
- Execute novamente o SQL completo
- Verifique se todas as tabelas foram criadas

### Erro: "Storage bucket not found"
- Verifique se os buckets foram criados
- Execute a parte de Storage do SQL novamente

### Erro: "RLS policy violation"
- Verifique se as políticas RLS estão ativas
- Confirme se as políticas permitem acesso público

## 📞 Suporte

Se encontrar problemas:

1. Verifique os logs do console (F12)
2. Verifique os logs do Supabase
3. Confirme se todas as variáveis de ambiente estão corretas
4. Teste cada funcionalidade individualmente

## 🎉 Pronto!

Sua aplicação Beauti Manage está configurada e funcionando em um novo servidor com nova instância do Supabase!

---

**Arquivos importantes criados/modificados:**
- ✅ `complete_database_schema_with_monthly_fees.sql` - SQL completo
- ✅ `ARQUIVOS_CONFIGURACAO_NOVO_SERVIDOR.md` - Lista de arquivos
- ✅ `GUIA_INSTALACAO_NOVO_SERVIDOR.md` - Este guia