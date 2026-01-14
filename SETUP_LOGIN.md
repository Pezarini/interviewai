# 🔐 Guia de Setup para Login

## ✅ O que foi feito

Criei um **guard híbrido** que aceita tokens tanto do **Supabase Auth** (sistema atual) quanto do **NextAuth.js** (sistema futuro conforme plano). Isso permite que o login funcione **AGORA** com Supabase, enquanto você migra gradualmente para NextAuth.js.

## 📋 O que falta configurar

### 1. Variáveis de Ambiente no Backend

No arquivo `interviewApi/.env`, configure:

```env
# Database
DATABASE_URL="postgresql://user:password@localhost:5432/interviewpro?schema=public"

# Supabase Auth (para funcionar AGORA)
SUPABASE_URL="https://your-project.supabase.co"
SUPABASE_ANON_KEY="your-supabase-anon-key"

# Server
PORT=3001
FRONTEND_URL="http://localhost:3000"
```

**Importante:** Use as **mesmas credenciais do Supabase** que estão no `.env.local` do frontend.

### 2. Configurar Banco de Dados

Execute as migrações do Prisma:

```bash
cd interviewApi
npx prisma migrate dev --name init
```

Ou, se você já tem um banco PostgreSQL configurado:

```bash
npx prisma db push
```

### 3. Gerar Prisma Client

```bash
cd interviewApi
npx prisma generate
```

### 4. Iniciar o Backend

```bash
cd interviewApi
npm run start:dev
```

O backend estará rodando em `http://localhost:3001`

## 🚀 Como funciona

### Fluxo de Autenticação

1. **Frontend (Supabase Auth):**
   - Usuário faz login na página `/auth/signin`
   - Supabase retorna uma sessão com `access_token`
   - O cliente HTTP (`interview/src/lib/service/client.ts`) pega o token

2. **Backend (Guard Híbrido):**
   - Recebe o token no header `Authorization: Bearer <token>`
   - Tenta validar como token do Supabase (atual)
   - Se válido, permite acesso aos endpoints

3. **Endpoints disponíveis:**
   - `POST /user/onboarding` - Completar onboarding
   - `GET /user/onboarding/check` - Verificar status
   - `GET /user/profile` - Obter perfil

## 🔄 Migração Futura para NextAuth.js

Quando quiser migrar para NextAuth.js (conforme plano):

1. Configure NextAuth.js no frontend
2. Configure `NEXTAUTH_SECRET` no backend `.env`
3. O guard híbrido já aceitará tokens JWT do NextAuth.js automaticamente
4. Remova as variáveis do Supabase quando não precisar mais

## ✅ Checklist

- [ ] Configurar `.env` no backend com credenciais do Supabase
- [ ] Configurar banco de dados PostgreSQL
- [ ] Executar migrations do Prisma
- [ ] Gerar Prisma Client
- [ ] Iniciar backend (`npm run start:dev`)
- [ ] Testar login no frontend
- [ ] Verificar se o token está sendo enviado corretamente

## 🐛 Troubleshooting

### Erro: "Missing Supabase environment variables"
- Verifique se `SUPABASE_URL` e `SUPABASE_ANON_KEY` estão configurados no `.env` do backend

### Erro: "Invalid token"
- Verifique se o token do Supabase está sendo enviado corretamente no header `Authorization`
- Verifique se as credenciais do Supabase no backend são as mesmas do frontend

### Erro: "Cannot connect to database"
- Verifique se o PostgreSQL está rodando
- Verifique a `DATABASE_URL` no `.env`
- Execute `npx prisma db push` para criar as tabelas


