# 🔧 Guia de Configuração do Webhook Mercado Pago

## ❌ Problema Identificado

O pagamento `124389279636` existe no Mercado Pago com status `pending`, mas não está sendo processado automaticamente pelo webhook. Isso acontece porque:

1. **Webhook não configurado**: O webhook não está configurado no painel do Mercado Pago
2. **Token no servidor**: O servidor de produção pode não estar lendo o token corretamente

## ✅ Solução: Configurar Webhook no Painel Mercado Pago

### Passo 1: Acessar o Painel do Mercado Pago
1. Acesse: https://www.mercadopago.com.br/developers/panel
2. Faça login com sua conta
3. Selecione sua aplicação

### Passo 2: Configurar Webhook
1. Vá em **"Webhooks"** no menu lateral
2. Clique em **"Criar webhook"**
3. Configure:
   - **URL**: `https://barbanegra.saloes.online/api/mercadopago-webhook`
   - **Eventos**: Selecione `payment`
   - **Versão da API**: `v1`

### Passo 3: Configurar Chave Secreta
- **Chave Secreta**: `afcba14bbf87b6131af489fa2cb75bf3945f03f371ffbcef897eaa285f9ac0bb`

### Passo 4: Verificar Variáveis de Ambiente no Servidor
Certifique-se de que o servidor de produção tem estas variáveis:
```
VITE_MERCADOPAGO_ACCESS_TOKEN=APP_USR-6537048369911507-083118-3dc878c5c7c6cb184ef65b4113d18090-89655358
REACT_APP_MERCADOPAGO_ACCESS_TOKEN=APP_USR-6537048369911507-083118-3dc878c5c7c6cb184ef65b4113d18090-89655358
```

## 🔍 Status do Pagamento Atual

**Payment ID**: `124389279636`
- **Status**: `pending` (aguardando pagamento)
- **Método**: `pix`
- **Valor**: R$ 1,00
- **External Reference**: `monthly_fee_1756682583037`
- **Data**: 2025-08-31T19:23:19.000-04:00

## 🚀 Próximos Passos

1. **Configure o webhook** seguindo os passos acima
2. **Teste com um novo pagamento** para verificar se funciona
3. **Monitore os logs** do servidor para debug
4. **Verifique se o pagamento atual é aprovado** - se for, será processado automaticamente

## 🔧 Debug Local

Para testar localmente, use:
```bash
node test-mercadopago-api.cjs  # Testa API do Mercado Pago
node process-pending-payment.cjs  # Simula webhook
```

## 📞 Suporte

Se o problema persistir:
1. Verifique os logs do servidor de produção
2. Confirme que o webhook está ativo no painel
3. Teste com um pagamento pequeno (R$ 0,01)