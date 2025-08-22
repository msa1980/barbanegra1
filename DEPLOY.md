# Deploy no Vercel - Guia Completo

Este guia explica como fazer o deploy da aplicação Beauti Manage no Vercel sem erros.

## 📋 Pré-requisitos

1. Conta no [Vercel](https://vercel.com)
2. Conta no [Supabase](https://supabase.com)
3. Repositório no GitHub/GitLab/Bitbucket

## 🚀 Passos para Deploy

### 1. Preparar o Repositório

```bash
# Fazer commit de todas as alterações
git add .
git commit -m "Configuração para deploy no Vercel"
git push origin main
```

### 2. Configurar no Vercel

1. Acesse [vercel.com](https://vercel.com) e faça login
2. Clique em "New Project"
3. Importe seu repositório
4. Configure as seguintes opções:
   - **Framework Preset**: Vite
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
   - **Install Command**: `npm install`

### 3. Configurar Variáveis de Ambiente

No painel do Vercel, vá em **Settings > Environment Variables** e adicione:

```
VITE_SUPABASE_PROJECT_ID=seu_project_id_aqui
VITE_SUPABASE_PUBLISHABLE_KEY=sua_publishable_key_aqui
VITE_SUPABASE_URL=https://seu_project_id.supabase.co
NODE_ENV=production
```

**Como obter as credenciais do Supabase:**
1. Acesse [supabase.com/dashboard](https://supabase.com/dashboard)
2. Selecione seu projeto
3. Vá em **Settings > API**
4. Copie:
   - **Project URL** → `VITE_SUPABASE_URL`
   - **Project ID** → `VITE_SUPABASE_PROJECT_ID`
   - **anon public key** → `VITE_SUPABASE_PUBLISHABLE_KEY`

### 4. Deploy

1. Clique em "Deploy"
2. Aguarde o build completar
3. Acesse sua aplicação no link fornecido

## 🔧 Arquivos de Configuração

Os seguintes arquivos foram criados/modificados para o deploy:

- `vercel.json` - Configurações do Vercel
- `vite.config.ts` - Otimizações para produção
- `.env.example` - Template das variáveis de ambiente
- `DEPLOY.md` - Este guia

## ✅ Verificações Pós-Deploy

1. **Teste a aplicação**: Navegue pelas páginas principais
2. **Verifique o Supabase**: Teste login e operações de banco
3. **Monitore erros**: Use o painel do Vercel para verificar logs

## 🐛 Solução de Problemas

### Erro: Cannot find module @rollup/rollup-linux-x64-gnu
Este erro é comum no ambiente Linux do Vercel devido a problemas com dependências opcionais do Rollup.

**Soluções implementadas (versão robusta):**
- Dependência `@rollup/rollup-linux-x64-gnu` instalada explicitamente como opcional
- Arquivo `.npmrc` configurado com:
  - `optional=true` e `include=optional`
  - `target_platform=linux` e `target_arch=x64`
  - `rollup_native=true`
- Script `prebuild` adicionado ao `package.json` para garantir instalação de dependências opcionais
- Package-lock.json regenerado com as configurações corretas

### Build falha
- Verifique se todas as dependências estão no `package.json`
- Confirme que não há erros de TypeScript
- Verifique os logs de build no Vercel
- Se houver erro de Rollup, verifique se o arquivo `.npmrc` está presente no repositório

### Variáveis de ambiente não funcionam
- Certifique-se de que começam com `VITE_`
- Verifique se foram adicionadas no painel do Vercel
- Redeploy após adicionar novas variáveis

### Erro 404 em rotas
- O arquivo `vercel.json` já está configurado para SPA
- Se persistir, verifique as configurações de roteamento

## 📞 Suporte

Se encontrar problemas:
1. Verifique os logs no painel do Vercel
2. Consulte a [documentação do Vercel](https://vercel.com/docs)
3. Verifique a [documentação do Supabase](https://supabase.com/docs)

---

**✨ Sua aplicação está pronta para produção!**