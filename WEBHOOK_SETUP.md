# Configuração de Webhook do Mercado Pago

Este guia explica como configurar as notificações webhook do Mercado Pago para processar pagamentos automaticamente.

## 📋 O que é um Webhook?

Um webhook é uma URL que o Mercado Pago chama automaticamente quando um evento acontece (como um pagamento ser aprovado). Isso permite que o sistema processe pagamentos em tempo real, mesmo que o usuário feche o navegador.

## 🔧 Configuração no Painel do Mercado Pago

### 1. Acesse o Painel do Mercado Pago

1. Entre em: https://www.mercadopago.com.br/developers
2. Faça login com sua conta
3. Vá em **"Suas integrações"**
4. Selecione sua aplicação

### 2. Configure as Notificações

1. No menu lateral, clique em **"Webhooks"** ou **"Notificações"**
2. Clique em **"Configurar notificações"**
3. Adicione a seguinte URL:

```
https://elegance.saloes.online/api/mercadopago-webhook
```

### 3. Selecione os Eventos

Marque os seguintes eventos para receber notificações:

- ✅ **Pagamentos** (`payment`)
- ✅ **Planos** (`plan`) - se usar assinaturas
- ✅ **Assinaturas** (`subscription`) - se usar assinaturas

### 4. Configurações Avançadas

- **Versão da API:** v1
- **Formato:** JSON
- **Método:** POST

## 🛠️ Implementação Técnica

### Endpoint do Webhook

O endpoint está implementado em:
```
api/mercadopago-webhook.js
```

### Fluxo de Processamento

1. **Mercado Pago envia notificação** → `POST /api/mercadopago-webhook`
2. **Sistema verifica o pagamento** → Consulta API do Mercado Pago
3. **Se aprovado** → Salva no banco de dados
4. **Atualiza histórico** → Registra a transação
5. **Responde ao Mercado Pago** → Confirma o recebimento

### Estrutura da Notificação

```json
{
  "id": 12345,
  "live_mode": true,
  "type": "payment",
  "date_created": "2024-01-15T10:30:00Z",
  "application_id": 123456789,
  "user_id": 987654321,
  "version": 1,
  "api_version": "v1",
  "action": "payment.created",
  "data": {
    "id": "1234567890"
  }
}
```

## 🔍 Testando o Webhook

### 1. Teste Local (Desenvolvimento)

Para testar localmente, use ngrok:

```bash
# Instalar ngrok
npm install -g ngrok

# Expor porta local
ngrok http 3000

# Use a URL gerada: https://abc123.ngrok.io/api/mercadopago-webhook
```

### 2. Teste em Produção

1. Faça um pagamento de teste
2. Verifique os logs no Vercel
3. Confirme se o pagamento foi salvo no banco

### 3. Simulador do Mercado Pago

Use o simulador oficial:
https://www.mercadopago.com.br/developers/pt/docs/checkout-pro/additional-content/test-integration

## 📊 Monitoramento

### Logs do Webhook

Verifique os logs em:
- **Vercel:** https://vercel.com/dashboard → Seu projeto → Functions
- **Mercado Pago:** Painel → Webhooks → Histórico

### Troubleshooting

#### Webhook não está sendo chamado
- ✅ Verifique se a URL está correta
- ✅ Confirme que os eventos estão selecionados
- ✅ Teste a URL manualmente

#### Erro 500 no webhook
- ✅ Verifique os logs do Vercel
- ✅ Confirme as variáveis de ambiente
- ✅ Teste a conexão com o Supabase

#### Pagamento não é salvo
- ✅ Verifique se o token do Mercado Pago está correto
- ✅ Confirme as permissões do Supabase
- ✅ Verifique se a tabela `monthly_fee_payments` existe

## 🔐 Segurança

### Validação de Origem

O webhook valida que a requisição vem do Mercado Pago através:
- Verificação do IP de origem
- Validação da assinatura (se configurada)
- Consulta à API oficial para confirmar o pagamento

### Variáveis de Ambiente

Certifique-se de que estas variáveis estão configuradas no Vercel:

```env
VITE_MERCADOPAGO_ACCESS_TOKEN=APP_USR-...
VITE_SUPABASE_URL=https://...
VITE_SUPABASE_PUBLISHABLE_KEY=eyJ...
```

## 📝 URLs Importantes

- **Webhook URL:** `https://elegance.saloes.online/api/mercadopago-webhook`
- **Painel MP:** https://www.mercadopago.com.br/developers
- **Documentação:** https://www.mercadopago.com.br/developers/pt/docs/webhooks
- **Simulador:** https://www.mercadopago.com.br/developers/pt/docs/checkout-pro/additional-content/test-integration

## ✅ Checklist de Configuração

- [ ] Webhook configurado no painel do Mercado Pago
- [ ] URL correta: `https://elegance.saloes.online/api/mercadopago-webhook`
- [ ] Eventos selecionados: `payment`
- [ ] Variáveis de ambiente configuradas no Vercel
- [ ] Teste realizado com pagamento simulado
- [ ] Logs verificados e funcionando
- [ ] Pagamento salvo corretamente no banco de dados

---

**⚠️ Importante:** Sempre teste o webhook em ambiente de desenvolvimento antes de usar em produção!