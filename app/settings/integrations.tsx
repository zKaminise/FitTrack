import { Screen, Text, Card, Row, Badge } from '@/components/ui';
import { useTheme } from '@/theme/ThemeProvider';
import { INTEGRATIONS, type IntegrationStatus } from '@/services/integrations';

const STATUS_LABEL: Record<IntegrationStatus, { label: string; tone: 'muted' | 'warn' }> = {
  implemented: { label: 'Conectar', tone: 'warn' },
  configurable: { label: 'Não configurado', tone: 'muted' },
  unavailable: { label: 'Em breve', tone: 'muted' },
};

/** Integrations status (§55). Honest states — nothing is faked. */
export default function IntegrationsScreen() {
  const { colors, spacing } = useTheme();
  return (
    <Screen scroll>
      <Text variant="title" style={{ marginBottom: spacing.md }}>Integrações</Text>
      <Text variant="body" color={colors.textMuted} style={{ marginBottom: spacing.lg }}>
        A arquitetura está pronta. A conexão real depende de credenciais e builds nativos (veja EXTERNAL_SETUP.md).
      </Text>
      {INTEGRATIONS.map((a) => {
        const st = STATUS_LABEL[a.status];
        return (
          <Card key={a.key} style={{ marginBottom: spacing.sm, gap: spacing.xs }}>
            <Row style={{ justifyContent: 'space-between' }}>
              <Text variant="heading">{a.label}</Text>
              <Badge label={st.label} color={st.tone === 'warn' ? colors.warning : colors.textMuted} />
            </Row>
            <Text variant="caption">{a.note}</Text>
          </Card>
        );
      })}
    </Screen>
  );
}
