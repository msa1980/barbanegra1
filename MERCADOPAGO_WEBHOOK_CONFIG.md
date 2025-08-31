# Configuração do Webhook do Mercado Pago

## Informações Importantes sobre Notificações

O Mercado Pago oferece dois tipos de notificações:

### 1. Webhooks (RECOMENDADO)
- ✅ **Utiliza HTTP REST** para notificar instantaneamente as atualizações
- ✅ **Maior segurança** na integração por meio de uma assinatura secreta
- ✅ **Validação garantida** que as notificações são enviadas pelo Mercado Pago
- ✅ **Notificação instantânea** dos eventos

### 2. IPN (DESCONTINUADO)
- ❌ **Será descontinuado em breve**
- ❌ **Pode demorar** alguns instantes para ser enviado
- ❌ **Não permite validação** mediante o header `x-Signature`

## Configuração no Painel do Mercado Pago

### Passo 1: Acessar "Suas Integrações"
1. Faça login no painel do Mercado Pago
2. Acesse **"Suas integrações"**
3. Selecione sua aplicação

### Passo 2: Configurar Webhooks
1. Na seção de **Webhooks**, clique em **"Configurar"**
2. Adicione a URL do webhook: `https://barbanegra.saloes.online/api/mercadopago-webhook`
3. **IMPORTANTE**: Selecione **"Webhook"** (não IPN)

### Passo 3: Ativar Tópicos de Notificação

Para pagamentos, você deve ativar o tópico:

| Evento | Nome em "Suas integrações" | Tópico | Produtos |
|--------|---------------------------|--------|----------|
| Criação e atualização de pagamentos | **Pagamentos** | `payment` | Checkout Transparente, Checkout Pro, Checkout Bricks |

**Marque a opção "Pagamentos"** para receber notificações sobre:
- ✅ Criação de pagamentos
- ✅ Atualização de status (pending → approved, rejected, etc.)
- ✅ Cancelamentos
- ✅ Estornos

### Passo 4: Verificar Configuração

Após salvar, verifique se:
- [x] URL do webhook está correta: `https://barbanegra.saloes.online/api/mercadopago-webhook`
- [x] Tipo está definido como **"Webhook"** (não IPN)
- [x] Tópico **"Pagamentos"** está ativado
- [x] Status está **"Ativo"**

## Fluxo de Funcionamento

1. **Cliente realiza pagamento** → Mercado Pago processa
2. **Mercado Pago envia notificação** → Webhook recebe POST com `id` e `topic`
3. **Webhook consulta API** → Busca dados completos do pagamento
4. **Sistema atualiza status** → Banco de dados é atualizado
5. **Cliente vê confirmação** → Interface reflete o novo status

## Teste da Configuração

Após configurar, você pode testar:

```bash
# Testar se o webhook está respondendo
node test-webhook.js
```

## Troubleshooting

### Problema: Status não atualiza após pagamento
**Possíveis causas:**
1. ❌ Tópico "Pagamentos" não está ativado
2. ❌ Webhook configurado como IPN em vez de Webhook
3. ❌ URL do webhook incorreta
4. ❌ Webhook não está ativo

### Problema: Webhook retorna erro 500
**Possíveis causas:**
1. ❌ Credenciais do Mercado Pago incorretas
2. ❌ ID de pagamento inválido (teste com ID real)
3. ❌ Problemas de conectividade com API do Mercado Pago

## URLs Importantes

- **Webhook URL**: `https://barbanegra.saloes.online/api/mercadopago-webhook`
- **Painel Mercado Pago**: https://www.mercadopago.com.br/developers/panel
- **Documentação Webhooks**: https://www.mercadopago.com.br/developers/pt/docs/your-integrations/webhooks

## Próximos Passos

1. ✅ Configurar webhook no painel (seguir passos acima)
2. ⏳ Testar com pagamento real
3. ⏳ Verificar logs de notificações no painel
4. ⏳ Monitorar atualizações de status no sistema