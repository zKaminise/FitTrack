import { View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { Screen, Text, Card, Row, Button, EmptyState } from '@/components/ui';
import { PostCard } from '@/components/PostCard';
import { useTheme } from '@/theme/ThemeProvider';
import { useApp } from '@/data/appStore';
import { t } from '@/i18n';

/** Public profile (§44, §54). Private data (weight, meals, onboarding) never shown. */
export default function UserProfileScreen() {
  const { colors, spacing } = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const app = useApp();
  const strings = t();
  const user = app.getUser(id);

  if (!user) return <Screen><EmptyState title="Usuário não encontrado" /></Screen>;

  const isSelf = id === app.currentUserId;
  const following = app.isFollowing(id);
  const blocked = app.isBlocked(id);
  const posts = app.visiblePosts('explore').filter((p) => p.authorId === id);
  const canSeePrivate = !user.isPrivate || following || isSelf;

  return (
    <Screen scroll>
      <Row gap={spacing.lg} style={{ marginBottom: spacing.lg }}>
        <View style={{ width: 64, height: 64, borderRadius: 32, backgroundColor: colors.accentSoft, alignItems: 'center', justifyContent: 'center' }}>
          <Text variant="title" color={colors.accent}>{user.name.charAt(0)}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text variant="title">{user.name}</Text>
          <Text variant="body" color={colors.textMuted}>@{user.username}</Text>
        </View>
      </Row>
      {user.bio ? <Text variant="body" style={{ marginBottom: spacing.md }}>{user.bio}</Text> : null}

      <Card style={{ marginBottom: spacing.lg }}>
        <Row style={{ justifyContent: 'space-around' }}>
          <Stat value={String(app.followersOf(id).length)} label={strings.profile.followers} />
          <Stat value={String(app.followingOf(id).length)} label={strings.profile.following} />
        </Row>
      </Card>

      {!isSelf ? (
        <Row gap={spacing.md} style={{ marginBottom: spacing.lg }}>
          {blocked ? (
            <Button title="Desbloquear" variant="secondary" style={{ flex: 1 }} onPress={() => app.unblock(id)} />
          ) : (
            <>
              <Button title={following ? 'Seguindo' : 'Seguir'} variant={following ? 'secondary' : 'primary'} style={{ flex: 1 }} onPress={() => (following ? app.unfollow(id) : app.follow(id))} />
              <Button title="Bloquear" variant="ghost" size="md" onPress={() => app.block(id)} />
            </>
          )}
        </Row>
      ) : null}

      {user.isPrivate && !canSeePrivate ? (
        <EmptyState icon="🔒" title="Conta privada" hint="Siga este perfil para ver as publicações." />
      ) : posts.length ? (
        posts.map((p) => <PostCard key={p.id} post={p} />)
      ) : (
        <EmptyState icon="📭" title="Nenhuma publicação" />
      )}
    </Screen>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  const { colors } = useTheme();
  return (
    <View style={{ alignItems: 'center' }}>
      <Text variant="heading" color={colors.text}>{value}</Text>
      <Text variant="caption">{label}</Text>
    </View>
  );
}
