# FitTrack

Aplicativo de treino, evolução e comunidade. Web/PWA mobile-first com Expo +
Expo Router + React Native Web + TypeScript, arquitetado para iOS, Android e Web
a partir de uma base de código compartilhada.

> Nome provisório. Identidade centralizada em tokens de design.

## Rodar em 30 segundos (sem backend)

```bash
cd fittrack
npm install
npm run web
```

Abre em `http://localhost:8081` em **modo demo** (dados locais, funciona sem
credenciais). Login demo: **demo@fittrack.app / demo1234**.

## Documentação

- [SETUP.md](SETUP.md) — como rodar e desenvolver
- [ARCHITECTURE.md](ARCHITECTURE.md) — arquitetura e camadas
- [PROJECT_STATUS.md](PROJECT_STATUS.md) — o que está pronto / parcial / configurável
- [EXTERNAL_SETUP.md](EXTERNAL_SETUP.md) — **passo a passo das configurações externas (Supabase, Google, IA, pagamentos, etc.)**
- [.env.example](.env.example) — variáveis de ambiente

## Princípio central (§77, §89)

O app responde três perguntas imediatamente:

1. **O que eu treino hoje?** — o motor de programação resolve a data.
2. **Quanto fiz da última vez?** — coluna *Anterior* e card *Última vez*.
3. **Preciso aumentar a carga?** — o motor de progressão sugere (você decide).

Invariante crítico: **template ≠ sessão** — substituição "só hoje" e edições de
template nunca reescrevem o histórico (§27, §60, §92).

## O que está implementado

Autenticação + onboarding completo · CRUD de treinos · programação (dias fixos,
ciclo rotativo, treino perdido) · periodização · execução com timer e
substituição · progressão de carga · histórico + gráficos · streak · biblioteca
de exercícios · refeições com macros · peso corporal · feed social · seguir /
bloquear · clubes · perfil · configurações · indicações · PRO/entitlements +
paywall · Coach com insights reais + geração de plano (mock funcional) · admin
com feature flags · PWA · schema Supabase + RLS + Edge Functions.

Detalhes e o que depende de configuração externa: [PROJECT_STATUS.md](PROJECT_STATUS.md).

## Qualidade

```bash
npm run typecheck   # TypeScript estrito, 0 erros
npm test            # 45 testes de domínio
npx expo export --platform web   # build de produção OK
```

Os testes cobrem os cenários obrigatórios do PROMPT MESTRE: ciclo rotativo sem
reset semanal (§90), dias fixos estáveis (§91), progressão 75%/manter/reduzir
(§34), streak com descanso (§41), além de geração de programa, histórico,
nutrição e entitlements.

## Privacidade & segurança

Dados privados (peso, alimentação, onboarding, histórico) são owner-only via RLS
(§61) e nunca aparecem em perfis públicos (§54). Chaves de IA/serviço nunca no
cliente — apenas em Edge Functions (§63). Sugestões são educacionais e não
substituem profissionais de saúde (§7).
