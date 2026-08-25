# EXTERNAL_SETUP — o que VOCÊ precisa configurar

Este é o guia das ações que exigem contas/credenciais externas. Enquanto nada
disto for feito, o app roda em **modo demo** (dados locais). Faça na ordem.

> Regra de ouro dos segredos:
> - **Pode ir no cliente** (`.env.local`, prefixo `EXPO_PUBLIC_`): URL do
>   Supabase e a **anon/publishable key**.
> - **SOMENTE no servidor** (Edge Function secrets, nunca `EXPO_PUBLIC_`):
>   `service_role`, chaves de API de IA, secrets de webhook de pagamento.

---

## 1. Supabase (o projeto JÁ EXISTE — só falta a anon key + migrations)

Projeto: **`twszrskepqseogjqpcss`** · URL: **`https://twszrskepqseogjqpcss.supabase.co`**
(a URL já está configurada no código e em `.env.local`).

**1.1 — Pegar a Publishable Key (chave recomendada do cliente):**
1. Abra o projeto existente: https://supabase.com/dashboard/project/twszrskepqseogjqpcss
2. Vá em **Project Settings → API → API Keys**.
3. Copie a **Publishable key** (`sb_publishable_...`). (NÃO a `secret`/`service_role`.)
4. Abra `fittrack/.env.local` e cole:
   ```env
   EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...   # ← cole aqui
   ```
   `EXPO_PUBLIC_SUPABASE_URL` e `EXPO_PUBLIC_DEMO_MODE=false` já estão preenchidos.
   (A legacy `anon` key ainda funciona como fallback em `EXPO_PUBLIC_SUPABASE_ANON_KEY`,
   mas a Publishable Key é a recomendada.)

**1.2 — Aplicar as migrations (você no terminal — a DB password nunca vai no código):**
```bash
npm i -g supabase          # se ainda não tiver a CLI
supabase login             # abre o navegador para autenticar
supabase link --project-ref twszrskepqseogjqpcss
supabase db push --dry-run # PRIMEIRO: confira que aplicará só 0001→0004, sem DROP inesperado
supabase db push           # depois: aplica; quando pedir a DB password, digite no terminal
```
Alternativa sem CLI: no painel, **SQL Editor**, rode `supabase/apply_all.sql`
(concatena `0001`→`0006` na ordem). Migrations individuais:
`0001_schema` → `0002_rls` → `0003_onboarding_challenges_storage` → `0004_seed`
→ `0005_fix_club_rls` (corrige recursão de RLS) → `0006_storage_limits`
(impõe tipo/tamanho de upload no Storage).

### Limpeza de dados de teste (QA)
Depois dos testes, rode `scripts/cleanup_test_data.sql` no SQL Editor para
remover contas de teste (`fittrack.*` / `club.*` / `qa.*` / `probe.*` @gmail.com)
e seus dados/arquivos — as seeds e usuários reais são preservados. Alternativa
server-side: `scripts/cleanup-test-data.ts` (requer `SUPABASE_SERVICE_ROLE_KEY`
no ambiente + flag `--confirm`; nunca no cliente).

**1.3 — Redirect URLs** (Authentication → URL Configuration):
```text
http://localhost:8081
https://SEU-DOMINIO-DE-PRODUCAO
fittrack://
```

**1.4 — E-mail** (Authentication → Providers → Email): para testar rápido,
**desative "Confirm email"** (senão o login só funciona após confirmar o e-mail).
> ⚠️ **DECISÃO PENDENTE antes de produção/testes públicos**: definir a política
> definitiva de verificação de e-mail (confirmação obrigatória ou não). Não
> esquecer de religar a confirmação antes de abrir para usuários reais.

**1.5 — Rode o app:** `npm run web`. Com a anon key presente, ele entra em
**modo real** automaticamente (o painel DEV mostra `SUPABASE · synced`).

---

## 2. Google OAuth (login com Google)

1. Acesse https://console.cloud.google.com e crie/selecione um projeto.
2. Vá em **APIs & Services → OAuth consent screen**, configure (User type
   External, nome do app, e-mail de suporte) e salve.
3. Vá em **APIs & Services → Credentials → Create Credentials → OAuth client ID**.
4. Application type: **Web application**.
5. Em **Authorized redirect URIs**, adicione o callback do Supabase:
   ```text
   https://xxxx.supabase.co/auth/v1/callback
   ```
6. Crie e copie o **Client ID** e o **Client Secret**.
7. No Supabase: **Authentication → Providers → Google** → cole Client ID e
   Client Secret → **Enable**.
8. Pronto. O botão "Entrar com Google" passa a funcionar na web.

---

## 3. Sign in with Apple (opcional, iOS)

1. Requer conta no **Apple Developer Program** (US$ 99/ano): https://developer.apple.com.
2. Em **Certificates, Identifiers & Profiles → Identifiers**, crie/edite o App ID
   `com.fittrack.app` e habilite **Sign In with Apple**.
3. Crie uma **Services ID** e uma **Key** (Sign in with Apple) e gere o segredo.
4. No Supabase: **Authentication → Providers → Apple** → preencha Services ID,
   Team ID, Key ID e a chave → **Enable**.
5. Adicione o redirect `https://xxxx.supabase.co/auth/v1/callback`.

---

## 4. Provedor de IA (geração de treino/dieta reais)

O app já gera planos com um mock determinístico. Para IA real:

1. Escolha um provedor e obtenha a chave:
   - OpenAI: https://platform.openai.com/api-keys → **Create new secret key**.
   - Anthropic: https://console.anthropic.com/ → **API Keys**.
2. Defina a chave como **secret da Edge Function** (NUNCA em `EXPO_PUBLIC_`):
   ```bash
   supabase secrets set OPENAI_API_KEY=sk-...        # ou
   supabase secrets set ANTHROPIC_API_KEY=sk-ant-...
   supabase secrets set AI_PROVIDER=openai            # ou anthropic
   ```
3. Faça o deploy da função:
   ```bash
   supabase functions deploy ai
   ```
4. No cliente, aponte o provedor em `.env.local`:
   ```env
   EXPO_PUBLIC_AI_PROVIDER=openai   # ou anthropic
   ```
   (O cliente só escolhe o provedor; a **chave nunca sai do servidor**.)

---

## 5. Exclusão de conta (LGPD)

1. Deploy da função de exclusão (usa `service_role`, injetado automaticamente):
   ```bash
   supabase functions deploy delete-account
   ```
2. Nada mais a fazer no cliente — "Excluir conta" chama esta função.

---

## 6. Pagamentos — Web (Stripe)

1. Crie conta em https://stripe.com e ative o modo de teste.
2. Em **Products**, crie o produto "FitTrack PRO" com preços mensal e anual.
3. Copie as chaves em **Developers → API keys**:
   - **Publishable key** (`pk_...`) → pode ir no cliente.
   - **Secret key** (`sk_...`) → **somente servidor**.
4. Configure um webhook (**Developers → Webhooks**) apontando para uma Edge
   Function `stripe-webhook` (a criar) e copie o **Signing secret** (`whsec_...`).
5. Guarde os secrets no servidor:
   ```bash
   supabase secrets set STRIPE_SECRET_KEY=sk_...
   supabase secrets set STRIPE_WEBHOOK_SECRET=whsec_...
   ```
6. Implemente o checkout/entitlement sync na função (contrato já previsto em
   `src/services/payments.ts`). Nunca coloque `sk_`/`whsec_` no cliente.

## 6b. Pagamentos — Nativo (Apple/Google via RevenueCat)

1. Crie conta em https://www.revenuecat.com.
2. Crie um app e conecte App Store Connect e Google Play.
3. Configure os produtos de assinatura em cada loja e no RevenueCat.
4. Copie a **Public SDK key** do RevenueCat (pode ir no cliente).
5. Integre o SDK no build nativo e sincronize o tier com o `EntitlementService`.
   (Requer contas Apple Developer e Google Play — ver itens 8 e 9.)

---

## 7. Strava

1. Em https://www.strava.com/settings/api crie um app.
2. Anote **Client ID** e **Client Secret** (secret só no servidor).
3. Defina o **Authorization Callback Domain** para o domínio do seu backend.
4. Implemente o fluxo OAuth server-side (adapter previsto em
   `src/services/integrations.ts`). Enquanto isso a UI mostra "Não configurado".

---

## 8. Garmin

1. Solicite acesso ao **Garmin Connect Developer Program**:
   https://developer.garmin.com/gc-developer-program/ (requer aprovação).
2. Após aprovado, obtenha as credenciais e implemente o adapter.
3. Até a aprovação, a UI exibe "Em breve" (status honesto).

---

## 9. Apple Health / Health Connect

- **Apple Health**: requer build nativo iOS + conta Apple Developer. Adicione as
  permissões HealthKit no `app.json` (`ios.infoPlist`) e integre `expo-health`
  ou módulo equivalente. Não funciona na web.
- **Health Connect (Android)**: requer build nativo + app Health Connect no
  dispositivo. Integre o módulo correspondente e declare as permissões.

---

## 10. Notificações push

1. **Nativo**: adicione `expo-notifications`, gere credenciais de push:
   - iOS: **APNs key** no Apple Developer.
   - Android: projeto **Firebase** → **FCM** (arquivo `google-services.json`).
2. Configure via EAS (`eas credentials`) e registre o token do dispositivo.
3. **Web Push**: requer gerar **VAPID keys** e estender o service worker
   (`public/sw.js`) com `push`/`notificationclick`.
4. Até lá, as notificações são **in-app** (já funcionam).

---

## 11. Analytics (opcional)

1. Crie conta no provedor (ex.: PostHog — https://posthog.com).
2. Copie a **Project API Key** (pode ir no cliente).
3. Defina:
   ```env
   EXPO_PUBLIC_ANALYTICS_PROVIDER=posthog
   ```
4. Implemente o provider em `src/services/analytics.ts` (hoje é `noop`).

---

## 12. Publicação nas lojas (quando decidir lançar)

- **Apple App Store**: conta Apple Developer (US$ 99/ano), `bundleIdentifier`
  `com.fittrack.app` já definido; use **EAS Build** (`eas build -p ios`).
- **Google Play**: conta Google Play Console (US$ 25 único), `package`
  `com.fittrack.app` já definido; `eas build -p android`.
- Ícones/splash de produção substituem os placeholders em `assets/`.
- **Nada será publicado sem a sua ação explícita.**

---

## Onde cada variável vai

| Variável | Local | Vai no cliente? |
|---|---|---|
| `EXPO_PUBLIC_SUPABASE_URL` | `.env.local` | ✅ sim |
| `EXPO_PUBLIC_SUPABASE_ANON_KEY` | `.env.local` | ✅ sim (RLS protege) |
| `EXPO_PUBLIC_AI_PROVIDER` | `.env.local` | ✅ sim (só o nome) |
| `OPENAI_API_KEY` / `ANTHROPIC_API_KEY` | `supabase secrets` | ⛔ NUNCA |
| `SUPABASE_SERVICE_ROLE_KEY` | Edge Function (auto) | ⛔ NUNCA |
| `STRIPE_SECRET_KEY` / `STRIPE_WEBHOOK_SECRET` | servidor | ⛔ NUNCA |
| Strava/Garmin **secret** | servidor | ⛔ NUNCA |
