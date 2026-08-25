import { Screen, Text, Card, Row, Button, Badge } from '@/components/ui';
import { ProgressBar } from '@/components/forms';
import { useTheme } from '@/theme/ThemeProvider';
import { useApp } from '@/data/appStore';
import { track } from '@/services/analytics';

/** Referrals (§9). Configurable reward threshold; progress; demo conversion. */
export default function ReferralsScreen() {
  const { colors, spacing } = useTheme();
  const app = useApp();
  const progress = app.referralProgress();

  return (
    <Screen scroll>
      <Text variant="title" style={{ marginBottom: spacing.md }}>Indicações</Text>

      <Card style={{ gap: spacing.md }}>
        <Text variant="label">SEU CÓDIGO</Text>
        <Text variant="title" color={colors.accent}>{app.profile.username}</Text>
        <Button title="Compartilhar convite" onPress={() => track('referral_sent')} />
      </Card>

      <Card style={{ marginTop: spacing.lg, gap: spacing.sm }}>
        <Row style={{ justifyContent: 'space-between' }}>
          <Text variant="heading">Progresso</Text>
          <Badge label={`${progress.confirmed}/${progress.required}`} color={colors.accent} bg={colors.accentSoft} />
        </Row>
        <ProgressBar value={progress.required ? progress.confirmed / progress.required : 0} />
        <Text variant="body" color={colors.textMuted}>
          {progress.unlocked
            ? '🎉 Recompensa desbloqueada! Você ganhou acesso PRO temporário.'
            : `Faltam ${progress.required - progress.confirmed} indicações confirmadas para liberar o recurso premium.`}
        </Text>
      </Card>

      <Text variant="heading" style={{ marginTop: spacing.xl, marginBottom: spacing.sm }}>
        Indicações ({app.referrals.length})
      </Text>
      {app.referrals.length === 0 ? (
        <Text variant="body" color={colors.textMuted}>Nenhuma indicação ainda.</Text>
      ) : (
        app.referrals.map((r) => (
          <Row key={r.id} style={{ justifyContent: 'space-between', paddingVertical: spacing.sm }}>
            <Text variant="body">{r.referredName ?? 'Convidado'}</Text>
            <Badge label={r.status === 'confirmed' ? 'Confirmada' : 'Pendente'} color={r.status === 'confirmed' ? colors.success : colors.textMuted} />
          </Row>
        ))
      )}

      <Button title="Simular indicação confirmada (demo)" variant="ghost" size="md" style={{ marginTop: spacing.lg }} onPress={() => app.addDemoReferral('Convidado ' + (app.referrals.length + 1))} />
    </Screen>
  );
}
