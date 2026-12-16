# InterviewAI (web)

Frontend em Next.js 14 (App Router), TypeScript e Tailwind CSS. Consome a API NestJS do mesmo projeto.

## Rodando

```bash
npm ci
npm run dev
```

A aplicação abre em `http://localhost:3000`. Variáveis de ambiente, em `.env.local`:

- `NEXT_PUBLIC_API_URL`: endereço da API (padrão `http://localhost:3005`).
- `NEXT_PUBLIC_APP_URL`: endereço público deste app, usado nos metadados (padrão `http://localhost:3000`).
- `NEXT_PUBLIC_ENABLE_MARKETING`: com `true`, a raiz mostra a landing e existem `/pricing`, `/features` e o cartão do plano Pro. Desligada (padrão), a raiz abre o login.

## Verificação

```bash
npm run lint
npm run build
npx tsx src/lib/analytics/derive-metrics.test.ts
```

O nome do produto e o logo em texto ficam em `src/lib/brand.ts`.
