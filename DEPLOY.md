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

Este erro ocorre quando o Rollup não consegue encontrar os bindings nativos para Linux no ambiente de build do Vercel.

**Solução implementada:**

1. **Instalação explícita da dependência nativa:**
   ```bash
   npm install @rollup/rollup-linux-x64-gnu --save-optional
   ```

2. **Configuração do .npmrc:**
   ```
   optional=true
   legacy-peer-deps=true
   engine-strict=false
   prefer-offline=false
   strict-ssl=true
   registry=https://registry.npmjs.org/
   include=optional
   target_platform=linux
   target_arch=x64
   rollup_native=true
   ```

3. **Script prebuild no package.json:**
   ```json
   {
     "scripts": {
       "prebuild": "npm install --include=optional && npm install @rollup/rollup-linux-x64-gnu --save-optional"
     }
   }
   ```

4. **Regeneração do package-lock.json:**
   - Remover o arquivo `package-lock.json` existente
   - Executar `npm install` para gerar um novo com as dependências corretas

### Erro: Failed to load native binding (SWC)

Este erro ocorre quando o SWC (Speedy Web Compiler) não consegue carregar os bindings nativos para Linux no ambiente de build do Vercel.

**Solução implementada:**

1. **Instalação explícita da dependência nativa do SWC:**
   ```bash
   npm install @swc/core-linux-x64-gnu --save-optional
   ```

2. **Configuração adicional no .npmrc:**
   ```
   # Configurações específicas para SWC
   swc_native=true
   target_libc=glibc
   ```

3. **Atualização do script prebuild:**
   ```json
   {
     "scripts": {
       "prebuild": "npm install --include=optional && npm install @swc/core-linux-x64-gnu --save-optional"
     }
   }
   ```

Estas soluções garantem que tanto o Rollup quanto o SWC tenham acesso aos módulos nativos necessários para o ambiente Linux do Vercel.

### Erro Persistente: Failed to load native binding (SWC) - Solução Robusta

Se o erro do SWC persistir mesmo após as correções anteriores, implemente esta solução mais robusta:

**1. Scripts otimizados no package.json:**
```json
{
  "scripts": {
    "prebuild": "npm install @swc/core-linux-x64-gnu@^1.13.4 @rollup/rollup-linux-x64-gnu@^4.47.1 --save-optional --force",
    "postinstall": "npm install @swc/core-linux-x64-gnu@^1.13.4 @rollup/rollup-linux-x64-gnu@^4.47.1 --save-optional --force --silent || true"
  }
}
```

**2. Configurações avançadas no .npmrc:**
```
# Configurações específicas para Vercel
vercel_build=true
node_env=production
optional_deps=true
native_modules=true
rebuild_native=true
```

**3. Configurações do vercel.json:**
```json
{
  "installCommand": "npm install --include=optional --force",
  "env": {
    "NODE_ENV": "production",
    "SWC_NATIVE": "true",
    "TARGET_LIBC": "glibc",
    "ROLLUP_NATIVE": "true"
  }
}
```

Esta solução força a instalação de dependências nativas tanto no prebuild quanto no postinstall, garantindo máxima compatibilidade com o ambiente Linux do Vercel.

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