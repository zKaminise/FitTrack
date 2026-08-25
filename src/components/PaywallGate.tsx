import { type ReactNode } from 'react';
import { useRouter } from 'expo-router';
import { Card, Text, Button, Row, Badge } from './ui';
import { useTheme } from '@/theme/ThemeProvider';
import { useEntitlements } from '@/hooks/useEntitlements';
import type { Capability } from '@/services/EntitlementService';

/**
 * Gates premium content centrally (§10, §11). If the user lacks the capability,
 * shows a locked state that routes to the paywall — the underlying data/flow is
 * preserved (e.g. onboarding data is kept even when generation is locked, §11).
 */
export function PaywallGate({ capability, title, children }: { capability: Capability; title: string; children: ReactNode }) {
  const { colors, spacing } = useTheme();
  const router = useRouter();
  const { can } = useEntitlements();

  if (can(capability)) return <>{children}</>;

  return (
    <Card style={{ gap: spacing.md, borderColor: colors.accent }}>
      <Row gap={spacing.sm}>
        <Badge label="PRO" color={colors.onAccent} bg={colors.accent} />
        <Text variant="heading">{title}</Text>
      </Row>
      <Text variant="body" color={colors.textMuted}>
        Este recurso faz parte do FitTrack PRO. Seus dados já preenchidos ficam salvos.
      </Text>
      <Button title="Conhecer o PRO" onPress={() => router.push('/pro')} />
    </Card>
  );
}
