# Solução para Erro 500 no Webhook do Mercado Pago

## Problema Identificado

O webhook está retornando erro 500 "Failed to get payment data" para o pagamento `124389279636` devido a um problema de autenticação com a API do Mercado Pago.

## Causa Raiz

O token de acesso do Mercado Pago não está sendo lido corretamente no servidor de produção, resultando em erro 401 "invalid access token" ao tentar acessar a API.

## Solução Implementada

### 1. Melhorias no Webhook (`api/mercadopago-webhook.js`)

- ✅ Adicionado logs detalhados para diagnóstico de problemas de token
- ✅ Implementado tratamento específico para erro 401 (unauthorized)
- ✅ Melhorado logging de headers e URLs de requisição
- ✅ Adicionado verificação de variáveis de ambiente

### 2. Logs de Diagnóstico

O webhook agora registra:
- Status do token (disponível/indisponível)
- Comprimento do token
- Variáveis de ambiente disponíveis
- Headers da requisição para Mercado Pago
- Detalhes completos de erros da API

### 3. Tratamento de Erros Aprimorado

- **401 Unauthorized**: Retorna status específico com mensagem clara
- **404 Not Found**: Pagamento não encontrado
- **500 Internal Error**: Outros erros da API

## Passos para Resolver no Servidor de Produção

### 1. Verificar Variáveis de Ambiente

No servidor de produção (Vercel), verifique se estas variáveis estão configuradas:

```bash
VITE_MERCADOPAGO_ACCESS_TOKEN=APP_USR-6537048369911507-083118-3dc878c5c7c6cb184ef65b4113d18090-89655358
REACT_APP_MERCADOPAGO_ACCESS_TOKEN=APP_USR-6537048369911507-083118-3dc878c5c7c6cb184ef65b4113d18090-89655358
```

### 2. Configurar no Painel do Vercel

1. Acesse https://vercel.com/dashboard
2. Selecione o projeto `barbanegra`
3. Vá em **Settings > Environment Variables**
4. Adicione/verifique as variáveis:
   - `VITE_MERCADOPAGO_ACCESS_TOKEN`
   - `REACT_APP_MERCADOPAGO_ACCESS_TOKEN`
5. **Importante**: Faça um novo deploy após alterar as variáveis

### 3. Testar o Webhook

Após configurar as variáveis:

1. Faça um novo deploy do projeto
2. Teste o webhook com uma nova transação
3. Monitore os logs do Vercel para verificar se o token está sendo lido corretamente

## Status do Pagamento 124389279636

- **ID**: 124389279636
- **Status**: pending (aguardando transferência PIX)
- **Valor**: R$ 1,00
- **External Reference**: monthly_fee_1756682583037
- **Método**: PIX

## Próximos Passos

1. ✅ **Configurar variáveis de ambiente no Vercel**
2. ✅ **Fazer novo deploy**
3. ✅ **Testar com nova transação**
4. ✅ **Monitorar logs para confirmar funcionamento**

## Logs Esperados Após Correção

```
[WEBHOOK] Verificando pagamento 124389279636
[WEBHOOK] Token disponível: SIM
[WEBHOOK] Token length: 73
[WEBHOOK] Status do pagamento: pending
[WEBHOOK] Pagamento processado com sucesso: pending
```

## Contato para Suporte

Se o problema persistir após seguir estes passos, verifique:

1. Se o token do Mercado Pago não expirou
2. Se as permissões da aplicação estão corretas
3. Se não há limitações de rate limit na API

---

**Data da Análise**: 31/08/2025  
**Status**: Solução implementada, aguardando configuração no servidor de produção