import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Screen, Text, Row, Chip, EmptyState, Button } from '@/components/ui';
import { PostCard } from '@/components/PostCard';
import { useTheme } from '@/theme/ThemeProvider';
import { useApp } from '@/data/appStore';
import { t } from '@/i18n';

type Filter = 'explore' | 'following' | 'clubs';

/** Feed (§42–43). Real posts from the store, filtered by tab. */
export default function FeedScreen() {
  const { colors, spacing } = useTheme();
  const router = useRouter();
  const app = useApp();
  const strings = t();
  const [filter, setFilter] = useState<Filter>('following');
  const posts = app.visiblePosts(filter);
  const unread = app.unreadCount();

  return (
    <Screen scroll>
      <Row style={{ justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.md }}>
        <Text variant="title">{strings.tabs.feed}</Text>
        <Row gap={spacing.md}>
          <Pressable onPress={() => router.push('/search')} hitSlop={8}><Text variant="heading">🔍</Text></Pressable>
          <Pressable onPress={() => router.push('/notifications')} hitSlop={8}>
            <Text variant="heading">🔔{unread ? ` ${unread}` : ''}</Text>
          </Pressable>
        </Row>
      </Row>

      <Row gap={spacing.sm} style={{ marginBottom: spacing.xl }}>
        <Chip label={strings.feed.explore} active={filter === 'explore'} onPress={() => setFilter('explore')} />
        <Chip label={strings.feed.following} active={filter === 'following'} onPress={() => setFilter('following')} />
        <Chip label={strings.feed.clubs} active={filter === 'clubs'} onPress={() => setFilter('clubs')} />
      </Row>

      {posts.length === 0 ? (
        filter === 'clubs' ? (
          <EmptyState icon="👥" title={strings.clubs.join} hint={strings.clubs.joinHint} action={<Button title={strings.clubs.exploreClubs} variant="secondary" onPress={() => router.push('/(tabs)/clubs')} />} />
        ) : (
          <EmptyState icon="📭" title={strings.feed.emptyFollowing} hint={strings.feed.emptyFollowingHint} />
        )
      ) : (
        posts.map((p) => <PostCard key={p.id} post={p} />)
      )}

      <Button title="+ Criar publicação" onPress={() => router.push('/create-post')} style={{ marginTop: spacing.md }} />
    </Screen>
  );
}
