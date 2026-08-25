# PROJECT_STATUS — FitTrack

Atualizado após a rodada de conexão real ao Supabase (projeto `twszrskepqseogjqpcss`).

## ✅ COMPLETE (UI + regra + persistência local + sync Supabase + testes)
- Núcleo de treino: treino de hoje, dias fixos, ciclo rotativo (sem reset semanal),
  treino perdido (manter/deslocar), periodização — §13–17
- CRUD de treinos/exercícios/séries/superset/substituição permanente — §25–26
- Execução: Anterior, última vez, melhor série, timer ±15s, substituir só hoje,
  resumo, percepção — §29–40
- Progressão de carga (sugestão) — §33–35 · Histórico imutável + gráficos — §36,§60,§92
- Streak — §41 · Peso corporal + gráfico — §52
- Biblioteca de exercícios (36, todos os grupos) + busca/filtros + custom — §18–22,§36
- Refeições reais (macros, slots, alimentos custom) — §48–50
- Feed/curtir/comentar/excluir/bloquear · seguir/seguidores · perfil público/privado — §42–44,§54
- Clubes (criar/entrar/sair/feed/membros/papéis) — §45–46
- **Desafios de clube + ranking** (métricas seguras, sem carga absoluta) — §27–28
- Perfil + edição · Configurações completas — §53,§55
- Indicações (recompensa configurável) — §9 · PRO/entitlements + paywall central — §10,§79,§80
- Coach: insights de dados reais + geração de plano (mock funcional) — §11,§64
- Admin: RBAC, feature flags, config de indicação, **importador CSV/JSON** — §38,§69,§70
- **Supabase real**: client central, Auth (email/senha), sessão/refresh, route guards,
  onboarding com resume multi-dispositivo, repositories, pull/push, fila offline,
  UUID no cliente, DevSyncPanel — §1,§5–9,§17–21,§49
- Schema + RLS + Edge Functions (`ai`, `delete-account`) + Storage buckets/policies — §59–62,§29
- PWA (manifest, service worker, +html) — §67 · i18n pt-BR/en/es com seletor — §39,§83

## 🟨 NEEDS USER CONFIGURATION (código pronto; falta credencial/ação sua)
- **Supabase Publishable Key** em `fittrack/.env.local` + `supabase db push`
  (migrations 0001→0004). Sem isso o app roda em modo demo. EXTERNAL_SETUP §1. **← ação principal**
- Política de confirmação de e-mail: decidir antes de produção (EXTERNAL_SETUP §8)
- Google/Apple login: habilitar provider no painel (email/senha já funciona) — §46
- Exclusão de conta hard: `supabase functions deploy delete-account` — §62

## 🧪 TESTES DE INTEGRAÇÃO AO VIVO — EXECUTADOS ✅ (Supabase real twszrskepqseogjqpcss)
**Rodada 1 (data):** schema (30 tabelas), seeds, auth, onboarding resume, treino
CRUD, sessão + substituir-só-hoje (template intacto), multi-dispositivo, histórico,
RLS entre 2 usuários, idempotência, nutrição/peso cross-client, clubes/feed/desafios.

**Rodada 2 — offline + storage (esta rodada):**
- **Offline UI E2E ao vivo**: edição offline (falha real de request ao host) →
  UI atualiza + persiste local + painel `error`/pending, sem crash.
- **Sobrevive ao restart**: reload com rede restaurada → merge dirty-gated
  **preserva** o dado não sincronizado (não reverte para o remoto) → reconcilia →
  **chega ao Supabase** (verificado no banco) → `synced`, dirty limpo, sem loop.
- **Storage RLS ao vivo** (2 usuários): B não escreve/sobrescreve/apaga arquivo de
  A; post-media isolado por pasta; exercise-media negado a usuário comum; avatar
  público legível. Buckets existem.
- Console limpo (aba nova): 0 erros.

**Bugs corrigidos nesta rodada** (encontrados nos testes reais):
1. RLS recursão infinita (42P17) clubs↔club_members → `0005_fix_club_rls.sql`.
2. `meal_entries.food_id` FK uuid incompatível com seeds → `text` (0001).
3. **Pull rodava antes da hidratação local** → merge lia estado obsoleto (gravava
   step 0). Corrigido: pull espera `store.hydrated && app.hydrated`.
4. **Loop infinito de push** (doPush recriado a cada render + setDirty) → gravava
   valores obsoletos em corrida. Corrigido: `doPush` estável via refs + single-flight
   + reconcile explícito pós-pull.

## 🔌 NEEDS EXTERNAL SERVICE (integração pronta; serviço não configurado)
- IA real (OpenAI/Anthropic): deploy da Edge Function `ai` + secret — §63
- Pagamentos (Stripe/RevenueCat/IAP) — §80,§45(pagamentos)
- Strava/Garmin/Apple Health/Health Connect (adapters + status "não configurado") — §55
- Push notifications (in-app já funciona; push requer APNs/FCM/VAPID + build) — §56
- Analytics real (camada noop pronta) — §65

## 🖼 NEEDS CONTENT
- Mídia licenciada dos exercícios: componente suporta image/gif/video/none e usa
  placeholder neutro até existir mídia própria — §23,§37
- Upload de imagem (avatar/post/clube): fluxo real implementado (expo-image-picker +
  Storage, validação tipo/tamanho, path por usuário, URL pública). Backend + RLS
  validados ao vivo; o seletor de arquivo do SO não é automatizável nos meus testes,
  então o clique-a-clique final é manual.

## 🔭 FUTURE PRODUCT IDEA (fora do escopo atual)
- Realtime em feed/clube (arquitetura permite; ativar seletivamente) — §33
- Aprovação manual de membros / solicitações de clube (papéis já modelados)
- Sync bidirecional com resolução de conflito avançada (hoje: last-write-wins)

## Entidades persistidas no Supabase (modo real)
user_profiles, onboarding_profiles (com current_step/completed), workouts,
workout_exercises, workout_programs (schedule), periodization_programs/_weeks,
workout_sessions/_session_exercises/_sets, exercises (custom), body_weight_logs,
foods (custom), meals/_entries, posts/comments/post_likes, follows/blocks,
clubs/club_members/club_challenges/_participants, referrals (leitura),
subscriptions (leitura), notifications (leitura), feature_flags (leitura).

## Ainda somente local (não crítico)
- Entitlement demo (“Ativar PRO demo”) e config de indicação são locais por
  design (alterações reais de plano/recompensa são server-side, §41/§42).
- Notifications e referrals: leitura via Supabase; escrita é server-side.

## Qualidade (última verificação)
- TypeScript: `tsc --noEmit` → 0 erros
- Lint: `npm run lint` (expo lint / eslint-config-expo) → 0 erros (warnings restantes não bloqueiam)
- Testes: 58 passando (`npm test`) — inclui merge dirty-gated (§30), tombstone (§32), mappers round-trip
- Build web: `expo export --platform web` → OK
- QA manual (modo demo): login → onboarding (12 passos) → clube → desafios/ranking,
  DevSyncPanel mostrando estado correto, sem erros de console.
