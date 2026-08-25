import { Screen, Text, Card, Row, Button, EmptyState } from '@/components/ui';
import { useTheme } from '@/theme/ThemeProvider';
import { useApp } from '@/data/appStore';

/** Blocked users (§55 Segurança). */
export default function BlockedScreen() {
  const { spacing } = useTheme();
  const app = useApp();
  const blocked = app.blocks.filter((b) => b.blockerId === app.currentUserId);

  if (blocked.length === 0) {
    return <Screen><EmptyState icon="🛡" title="Nenhum usuário bloqueado" /></Screen>;
  }

  return (
    <Screen scroll>
      <Text variant="title" style={{ marginBottom: spacing.md }}>Usuários bloqueados</Text>
      {blocked.map((b) => {
        const u = app.getUser(b.blockedId);
        return (
          <Card key={b.blockedId} style={{ marginBottom: spacing.sm }}>
            <Row style={{ justifyContent: 'space-between' }}>
              <Text variant="heading">{u?.name ?? b.blockedId}</Text>
              <Button title="Desbloquear" variant="ghost" size="md" onPress={() => app.unblock(b.blockedId)} />
            </Row>
          </Card>
        );
      })}
    </Screen>
  );
}
