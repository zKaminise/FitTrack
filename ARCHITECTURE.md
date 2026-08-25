# Arquitetura — FitTrack

## Princípios

1. **Local-first** — as telas dependem de _stores_ locais (persistidos em
   AsyncStorage), não do backend. O app funciona 100% sem credenciais (modo
   demo) e o Supabase entra como implementação por baixo dos stores, sem mexer
   nas telas. Um treino em andamento nunca se perde (§66).
2. **Domínio puro e testado** — toda regra de negócio (programação, progressão,
   streak, geração, histórico, nutrição, entitlements) vive em `src/domain`,
   sem dependências de React/RN, e é coberta por testes (`npm test`).
3. **Template ≠ Sessão** — o modelo do treino nunca é alterado por uma sessão.
   Cada sessão guarda um snapshot; histórico é imutável (§27, §60, §92).
4. **Segredos só no servidor** — nada privilegiado no cliente. Chaves de IA e
   `service_role` vivem em Edge Functions (§63, SEGREDOS).
5. **Design em tokens** — cor, spacing, radius, tipografia centralizados; troca
   de marca sem tocar telas (§3).

## Camadas

```
app/                         Rotas (Expo Router) — só composição/telas
  (auth)/                    Login, cadastro, recuperação
  (onboarding)/              Fluxo conversacional de 12 passos
  (tabs)/                    Feed · Treinos · Clubes · Refeições · Perfil
  session.tsx                Execução do treino (fluxo §89)
  workout/ program/ coach/ … Editores, programação, IA, etc.
src/
  theme/                     Tokens + ThemeProvider (dark padrão, laranja)
  domain/                    REGRAS PURAS (sem UI):
    scheduling/              motores: dias fixos, ciclo rotativo, periodização
    progression/             sugestão de carga, volume, 1RM
    streak, history,         gamificação e agregações
    generator, insights,     geração de programa e insights do Coach
    nutrition, entitlements  metas de macro e regras de PRO
  data/                      Stores locais + seed + repositórios Supabase
    store.tsx                domínio de treino (templates, schedule, sessões…)
    appStore.tsx             social, nutrição, perfil, growth
    persist.ts               reducer persistido (hidratação + escrita)
    sync.ts                  fila offline + retry
    supabase/                client + repositories (swap-in do backend)
  auth/                      AuthProvider + serviços demo/Supabase
  services/                  AIService, EntitlementService, payments,
                             integrations, notifications, analytics, rbac
  components/                UI kit reutilizável (§82)
  config/                    env, feature flags
  i18n/                      strings pt-BR (arquitetura para en/es)
supabase/
  migrations/                schema + RLS
  functions/                 Edge Functions (ai, delete-account) — Deno
```

## Fluxo de dados

```
Tela ──> useStore()/useApp()/useAuth() ──> store local (persistido)
                                   │
                                   └─(quando configurado)─> repositories ─> Supabase
                                                              via fila sync.ts (offline/retry)
```

## Providers (ordem em `app/_layout.tsx`)

`SafeAreaProvider → QueryClient → ThemeProvider → AuthProvider →
AppStoreProvider → StoreProvider → AuthGate → Stack`

`AuthGate` aplica a proteção de rotas: sem sessão → `(auth)`; com sessão e
onboarding incompleto → `(onboarding)`; caso contrário, app.

## Motores (o diferencial)

| Motor | Arquivo | Testes |
|---|---|---|
| Dias fixos / ciclo rotativo / treino perdido | `domain/scheduling/resolveDay.ts` | §90, §91, §16 |
| Periodização | idem | §17 |
| Progressão de carga | `domain/progression/progression.ts` | §34 |
| Streak | `domain/streak.ts` | §41 |
| Geração de programa | `domain/generator.ts` | ✓ |
| Histórico/volume | `domain/history.ts` | ✓ |
| Insights do Coach | `domain/insights.ts` | ✓ |
| Nutrição (metas) | `domain/nutrition.ts` | ✓ |
| Entitlements | `domain/entitlements.ts` | ✓ |

## Backend Supabase (conectado)

Fluxo real de dados:

```
UI → useStore()/useApp() → stores locais (persistidos) ← SupabaseSyncProvider →
     repositories → Supabase (Auth, Postgres+RLS, Storage)
```

- **Chave do cliente**: `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (recomendada,
  `sb_publishable_...`); `EXPO_PUBLIC_SUPABASE_ANON_KEY` é fallback legado.
  `env.supabaseKey` resolve uma das duas. Nunca `service_role`/secret no cliente.
- **Modo**: `isDemoMode()` (env). `false` + chave presente ⇒ modo real. Demo e
  real usam chaves de persistência separadas (`fittrack.*.demo` / `.real`).
- **Pull dirty-gated** (§29), **após hidratação**: `SupabaseSyncProvider` só puxa
  quando `store.hydrated && app.hydrated` (evita ler estado inicial obsoleto). Se o
  local NÃO tem mudanças pendentes (`dirty=false`), substitui pelo remoto (refresh
  multi-dispositivo). Se tem (`dirty=true`, ex.: treino offline), faz **merge**
  (remoto como base, registros locais vencem por id, tombstones removidos) e
  reconcilia (push explícito) — mudanças não sincronizadas **nunca** são destruídas.
- **Push**: `doPush` é **estável** (lê o estado mais recente via refs) e
  **single-flight** (`inFlight`), então nunca entra em loop. Mudanças reais nas
  fatias disparam push com debounce (1,2 s); retry a cada 15 s; `dirty` persistido
  em AsyncStorage sobrevive a reload. Todas as escritas são upsert por UUID
  (idempotente — retry nunca duplica).
- **Repositories** (`src/data/supabase/`): único ponto que fala com o banco;
  `mappers.ts` faz row↔domínio (com testes).
- **Auth**: `AuthProvider` seleciona `supabaseAuthService` no modo real
  (persistência/refresh pelo SDK). Perfil é criado no primeiro pull (`ensure`).

### Estratégia de conflito, merge, deletes e idempotência (§20, §29–32)

- **UUID no cliente** (`ids.ts`) — registros criados offline já nascem com id
  estável, evitando reconstrução de relacionamentos no sync (§21).
- **Merge seguro** (`supabase/merge.ts`, testado): `mergeById` = remoto ∪ local,
  local vence por id, menos tombstones. Usado no pull quando há mudanças locais
  pendentes → **nunca perde dado não sincronizado** (§29/§30).
- **Idempotência** (§31): todo write é **upsert por id**. Um retry (timeout →
  reenvio) nunca duplica sessão/série/post/refeição/comentário (comentários
  também upsert por id do cliente).
- **Sessões concluídas imutáveis**: upsert por id, nunca delete de filhos — uma
  sessão histórica jamais é sobrescrita por dado parcial (§60, §92).
- **Filhos de template** usam replace-por-pai (delete+insert) para refletir
  remoções/reordenações de forma determinística.
- **Deletes** (§32): tombstones por entidade deletável (hoje: templates, em
  `store.deletedIds`). O merge exclui ids tombstoneados (não ressuscita) e o push
  remove os órfãos no remoto; após push OK, `clearDeleted()` limpa os tombstones.
  Estratégia: **hard delete** para templates; sessões não são deletáveis na UI.
- Referrals e entitlements são **somente-leitura no cliente** (criação/alteração
  server-side, anti-abuse §42 / privilégio §41). RLS bloqueia escrita indevida.

### Edge Functions (§35)

- `delete-account`: valida o JWT do chamador (`auth.getUser`) e deleta **apenas o
  próprio usuário** com `service_role` — nunca confia em `userId` do body.
- `ai`: exige sessão autenticada válida (valida o JWT) antes de chamar o modelo;
  a chave do provedor de IA vive só como secret server-side.

### Segurança de segredos

Só `EXPO_PUBLIC_SUPABASE_URL` e `EXPO_PUBLIC_SUPABASE_ANON_KEY` vão ao cliente.
`service_role`, DB password e chaves de IA/pagamento ficam **apenas** em Edge
Function secrets / ambiente server-side. Ver `EXTERNAL_SETUP.md`.
