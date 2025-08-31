# 📋 Arquivos de Configuração para Novo Servidor

## 🔧 Arquivos que DEVEM ser modificados para nova instalação

### 1. Configurações de Ambiente

#### `.env` (OBRIGATÓRIO)
```bash
# Supabase Configuration
VITE_SUPABASE_PROJECT_ID=xgvgrmkvlibypfzgveab
VITE_SUPABASE_PUBLISHABLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InhndmdybWt2bGlieXBmemd2ZWFiIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTY0MTkyNDUsImV4cCI6MjA3MTk5NTI0NX0.ZEj_FAbtL-QMmqixTpB8KC5zN70VSyXjhaiRux7VeBU
VITE_SUPABASE_URL=https://xgvgrmkvlibypfzgveab.supabase.co

# Environment
NODE_ENV=production

# Site Configuration
VITE_SITE_URL=https://barbanegra.saloes.online

# Mercado Pago Configuration
REACT_APP_MERCADOPAGO_ACCESS_TOKEN=APP_USR-6537048369911507-083118-3dc878c5c7c6cb184ef65b4113d18090-89655358
VITE_MERCADOPAGO_ACCESS_TOKEN=APP_USR-6537048369911507-083118-3dc878c5c7c6cb184ef65b4113d18090-89655358
```

**Variáveis que precisam ser alteradas:**
- `VITE_SUPABASE_PROJECT_ID`: ID do projeto Supabase
- `VITE_SUPABASE_PUBLISHABLE_KEY`: Chave pública do Supabase
- `VITE_SUPABASE_URL`: URL do projeto Supabase
- `REACT_APP_MERCADOPAGO_ACCESS_TOKEN`: Token de acesso do Mercado Pago
- `VITE_MERCADOPAGO_ACCESS_TOKEN`: Token de acesso do Mercado Pago (Vite)

**Variáveis de configuração do site:**
- `VITE_SITE_URL`: URL do site (configurada para https://barbanegra.saloes.online)

> **Nota:** O sistema está configurado especificamente para o domínio barbanegra.saloes.online em produção.

#### `.env.example` (OPCIONAL - apenas para referência)
- Arquivo de exemplo com placeholders
- Não precisa ser modificado, apenas usado como referência

### 2. Configuração do Cliente Supabase

#### `src/integrations/supabase/client.ts`
- **Linha ~6-8**: URLs e chaves do Supabase
- Geralmente usa variáveis de ambiente, então só precisa modificar se hardcoded

### 3. Scripts de Banco de Dados

#### `restore_database.mjs` (se usado)
- **Linha ~3-5**: URL e chave do Supabase
- Usado para restaurar dados do banco

### 4. Webhooks e APIs

#### `api/mercadopago-webhook.js`
- **Linha ~8-10**: Configurações do Supabase
- **Linha ~15-20**: URLs de webhook do Mercado Pago

#### `webhook-server.cjs`
- **Linha ~5-7**: URL e chave do Supabase
- **Linha ~25-30**: Configurações de webhook

### 5. Configurações de Produção

#### `PRODUCTION_SETUP.md` (OPCIONAL - apenas documentação)
- Contém instruções e exemplos
- Pode ser atualizado com novas URLs de produção

#### `WEBHOOK_SETUP.md` (OPCIONAL - apenas documentação)
- Instruções para configurar webhooks
- Atualizar URLs de exemplo se necessário

#### `MERCADOPAGO_WEBHOOK_CONFIG.md` (OPCIONAL - apenas documentação)
- Configurações específicas do Mercado Pago
- Atualizar URLs de produção

### 6. Arquivos de Deploy

#### `vercel.json` (se usando Vercel)
- Pode conter configurações específicas de ambiente

#### `package.json`
- Geralmente não precisa modificar
- Verificar se há scripts com URLs hardcoded

## 🚨 ARQUIVOS CRÍTICOS (OBRIGATÓRIOS)

1. **`.env`** - Configurações principais
2. **`api/mercadopago-webhook.js`** - Webhook do Mercado Pago
3. **`webhook-server.cjs`** - Servidor de webhook
4. **`restore_database.mjs`** - Se usado para migração

## 📝 ARQUIVOS OPCIONAIS (Documentação)

1. `PRODUCTION_SETUP.md`
2. `WEBHOOK_SETUP.md`
3. `MERCADOPAGO_WEBHOOK_CONFIG.md`
4. `.env.example`

## ⚡ PROCESSO RECOMENDADO

1. **Criar nova instância Supabase**
2. **Executar o SQL completo**: `complete_database_schema_with_monthly_fees.sql`
3. **Modificar arquivo `.env`** com novas credenciais
4. **Atualizar webhooks** nos arquivos da pasta `api/`
5. **Configurar Mercado Pago** com novas URLs
6. **Testar todas as funcionalidades**

## 🔍 COMO IDENTIFICAR VALORES A MODIFICAR

Procure por:
- `supabase.co` (URLs antigas)
- Project IDs antigos
- Chaves antigas (anon keys)
- URLs de webhook antigas
- Tokens do Mercado Pago

## ✅ VERIFICAÇÃO FINAL

- [ ] Banco de dados criado e populado
- [ ] Arquivo `.env` atualizado
- [ ] Webhooks configurados
- [ ] Storage configurado (buckets criados)
- [ ] RLS policies ativas
- [ ] Mercado Pago configurado
- [ ] Aplicação funcionando localmente
- [ ] Deploy em produção testado