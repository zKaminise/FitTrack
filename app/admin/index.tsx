import { View } from 'react-native';
import { Screen, Text, Card, Row, EmptyState, Badge } from '@/components/ui';
import { Toggle, Stepper, ListItem } from '@/components/forms';
import { useTheme } from '@/theme/ThemeProvider';
import { useRouter } from 'expo-router';
import { useIsAdmin } from '@/services/rbac';
import { useFeatureFlags, setFlag, type FeatureFlag } from '@/config/featureFlags';
import { useApp } from '@/data/appStore';
import { allExercises } from '@/data/exerciseRegistry';

/** Admin area (§69–70). RBAC-guarded. Manage flags, referral rules, content. */
export default function AdminScreen() {
  const { colors, spacing } = useTheme();
  const isAdmin = useIsAdmin();
  const flags = useFeatureFlags();
  const app = useApp();
  const router = useRouter();

  if (!isAdmin) {
    return <Screen><EmptyState icon="🔒" title="Acesso restrito" hint="Esta área é exclusiva para administradores." /></Screen>;
  }

  return (
    <Screen scroll>
      <Text variant="title" style={{ marginBottom: spacing.md }}>Administração</Text>

      <Section title="Feature flags">
        {(Object.keys(flags) as FeatureFlag[]).map((f) => (
          <Toggle key={f} label={f} value={flags[f]} onValueChange={(v) => setFlag(f, v)} />
        ))}
      </Section>

      <Section title="Recompensa por indicação">
        <Row style={{ justifyContent: 'space-between' }}>
          <Text variant="body">Indicações necessárias</Text>
          <Stepper value={app.referralConfig.requiredReferrals} min={1} max={20} onChange={(n) => app.setReferralConfig({ requiredReferrals: n })} />
        </Row>
        <Row style={{ justifyContent: 'space-between' }}>
          <Text variant="body">Dias de recompensa</Text>
          <Stepper value={app.referralConfig.rewardDays} min={7} max={365} step={7} onChange={(n) => app.setReferralConfig({ rewardDays: n })} />
        </Row>
      </Section>

      <Section title="Biblioteca de exercícios">
        <ListItem title={`${allExercises().length} exercícios cadastrados`} subtitle="Ver biblioteca" onPress={() => router.push('/add-exercise')} />
        <ListItem title="Importar CSV / JSON" subtitle="Importação em massa validada" onPress={() => router.push('/admin/import-exercises')} />
        <Text variant="caption" color={colors.textMuted}>
          A gestão completa de exercícios, denúncias, posts e planos usa o backend Supabase com RBAC (ver EXTERNAL_SETUP.md).
        </Text>
      </Section>

      <Section title="Moderação">
        <ListItem title="Denúncias" subtitle="0 pendentes" />
        <ListItem title="Posts reportados" subtitle="0 pendentes" />
      </Section>
    </Screen>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  const { spacing } = useTheme();
  return (
    <View style={{ marginBottom: spacing.lg }}>
      <Text variant="label" style={{ marginBottom: spacing.xs }}>{title.toUpperCase()}</Text>
      <Card>{children}</Card>
    </View>
  );
}
