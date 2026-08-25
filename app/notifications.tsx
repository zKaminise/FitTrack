import { useEffect } from 'react';
import { Screen, Text, Card, Row, EmptyState } from '@/components/ui';
import { useTheme } from '@/theme/ThemeProvider';
import { useApp } from '@/data/appStore';

const ICON: Record<string, string> = {
  workout_today: '🏋️', rest_over: '⏱', streak: '🔥', comment: '💬', like: '❤️', follow: '👤', club_invite: '👥',
};

/** In-app notifications (§56). Push infra prepared separately (notifications service). */
export default function NotificationsScreen() {
  const { colors, spacing } = useTheme();
  const app = useApp();

  useEffect(() => {
    app.markAllRead();
  }, []);

  if (app.notifications.length === 0) {
    return <Screen><EmptyState icon="🔔" title="Nenhuma notificação" hint="Você está em dia." /></Screen>;
  }

  return (
    <Screen scroll>
      <Text variant="title" style={{ marginBottom: spacing.md }}>Notificações</Text>
      {app.notifications.map((n) => (
        <Card key={n.id} style={{ marginBottom: spacing.sm }}>
          <Row gap={spacing.md}>
            <Text variant="title">{ICON[n.kind] ?? '🔔'}</Text>
            <Row style={{ flex: 1 }}>
              <Text variant="body" style={{ flex: 1 }}>
                <Text variant="heading">{n.title}</Text>
                {'  '}
                <Text variant="body" color={colors.textMuted}>{n.body}</Text>
              </Text>
            </Row>
          </Row>
        </Card>
      ))}
    </Screen>
  );
}
