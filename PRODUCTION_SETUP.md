# Configuração para Produção

## ✅ Configurações Implementadas

Este documento descreve as configurações necessárias para executar o sistema em produção.

### 1. Token do Mercado Pago

**Arquivo:** `.env`

- ✅ **Token atualizado:** De `TEST-...` para `APP_USR-...` (produção)
- ✅ **Variáveis configuradas:**
  - `REACT_APP_MERCADOPAGO_ACCESS_TOKEN=APP_USR-5061559051928054-072714-7eaa1048943f13867d3ee99653c1673c-89655358`
  - `VITE_MERCADOPAGO_ACCESS_TOKEN=APP_USR-5061559051928054-072714-7eaa1048943f13867d3ee99653c1673c-89655358`

### 2. Ambiente de Produção

**Arquivo:** `.env`

- ✅ **NODE_ENV:** Configurado para `production`
- ✅ **API Endpoints:** Usando `https://api.mercadopago.com` (produção)

### 3. URLs de Retorno

**Arquivo:** `src/api/mercadopago.ts`

- ✅ **URLs configuradas:** `https://elegance.saloes.online/admin-login`
- ✅ **Aplicadas para:** success, failure, pending

### 4. Configurações do Mercado Pago

**Arquivo:** `src/api/mercadopago.ts`

- ✅ **Métodos de pagamento:** Todos habilitados
- ✅ **Parcelamento:** Até 12x
- ✅ **Statement descriptor:** "ELEGANCE BEAUTY"
- ✅ **Expiração:** Desabilitada

## 🚀 Deploy no Vercel

Para fazer o deploy no Vercel, configure as seguintes variáveis de ambiente:

### Variáveis Obrigatórias:

```bash
# Supabase
VITE_SUPABASE_PROJECT_ID=hfrlcolvnqhombilvulh
VITE_SUPABASE_PUBLISHABLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imhmcmxjb2x2bnFob21iaWx2dWxoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTU3OTI0MjcsImV4cCI6MjA3MTM2ODQyN30.R-n2HRUMh51_AxAtFPKGQ9DiIjpEcIp8wLQw-1wmW8g
VITE_SUPABASE_URL=https://hfrlcolvnqhombilvulh.supabase.co

# Ambiente
NODE_ENV=production

# Mercado Pago
REACT_APP_MERCADOPAGO_ACCESS_TOKEN=APP_USR-5061559051928054-072714-7eaa1048943f13867d3ee99653c1673c-89655358
VITE_MERCADOPAGO_ACCESS_TOKEN=APP_USR-5061559051928054-072714-7eaa1048943f13867d3ee99653c1673c-89655358
```

### Passos para Deploy:

1. **Acesse:** https://vercel.com/dashboard
2. **Selecione:** Seu projeto
3. **Vá em:** Settings > Environment Variables
4. **Adicione:** Cada variável listada acima
5. **Faça:** Redeploy do projeto

## ⚠️ Importante

- **Token de Produção:** Certifique-se de usar o token `APP_USR-...` em produção
- ✅ **URLs:** Todas as URLs estão configuradas para `https://elegance.saloes.online`
- **Ambiente:** O sistema detecta automaticamente o ambiente baseado no `NODE_ENV`

## ✅ Status

- [x] Token do Mercado Pago atualizado para produção
- [x] NODE_ENV configurado para production
- [x] URLs de retorno configuradas para domínio de produção
- [x] API endpoints configurados para produção
- [x] Configurações de pagamento otimizadas

**Sistema pronto para produção!** 🎉