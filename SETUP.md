# SETUP — rodar e desenvolver

## Pré-requisitos
- Node 20+ (testado com Node 22)
- npm 10+

## Rodar (modo demo, sem backend)
```bash
cd fittrack
npm install
npm run web        # abre em http://localhost:8081
```
O app já funciona com dados locais (seed). Login demo: **demo@fittrack.app / demo1234**.

## Comandos
```bash
npm run web        # PWA / navegador
npm run ios        # requer macOS + Xcode
npm run android    # requer Android SDK
npm run typecheck  # TypeScript estrito (sem erros)
npm test           # testes de domínio (45 testes)
npx expo export --platform web   # build de produção web (dist/)
```

## Conectar ao Supabase
Ver `EXTERNAL_SETUP.md` (seção 1). Em resumo: crie `.env.local` a partir de
`.env.example`, preencha URL + anon key, rode as migrations, defina
`EXPO_PUBLIC_DEMO_MODE=false`.

## Estrutura
Ver `ARCHITECTURE.md`. Regra prática: **telas em `app/`, regras em `src/domain/`,
dados em `src/data/`**. Nada de lógica de banco dentro de componente.

## Modo demo vs produção
- `EXPO_PUBLIC_DEMO_MODE=true` (padrão): auth e dados locais, tudo navegável.
- Sem as env vars do Supabase, o app força o modo demo automaticamente.
- Dados demo (seed) não se misturam com produção — vivem só no AsyncStorage local.

## Testes
`npm test` compila `src/domain` + `src/auth/validation` e roda o runner do Node.
Inclui os testes obrigatórios §90 (ciclo rotativo), §91 (dias fixos), §34
(progressão), §41 (streak), além de geração, histórico, nutrição e entitlements.
