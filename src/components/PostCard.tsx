import { useState } from 'react';
import { Image, Pressable, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useTheme } from '@/theme/ThemeProvider';
import { Text, Card, Row, Badge } from './ui';
import { TextField } from './forms';
import { useApp } from '@/data/appStore';
import type { Post } from '@/data/appTypes';

const KIND_BADGE: Record<Post['kind'], string> = {
  text: '', photo: '📷 Foto', workout: '🏋️ Treino', record: '⭐ Recorde', progress: '📈 Evolução', meal: '🍽 Refeição',
};

/** Feed post card (§43): like, comment, delete-own, block author. */
export function PostCard({ post }: { post: Post }) {
  const { colors, spacing, radius } = useTheme();
  const router = useRouter();
  const app = useApp();
  const [showComments, setShowComments] = useState(false);
  const [comment, setComment] = useState('');
  const liked = post.likedBy.includes(app.currentUserId);
  const mine = post.authorId === app.currentUserId;

  return (
    <Card style={{ marginBottom: spacing.md, gap: spacing.sm }}>
      <Row style={{ justifyContent: 'space-between' }}>
        <Pressable onPress={() => router.push(`/user/${post.authorId}`)}>
          <Row gap={spacing.sm}>
            <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: colors.accentSoft, alignItems: 'center', justifyContent: 'center' }}>
              <Text color={colors.accent} weight="700">{post.authorName.charAt(0)}</Text>
            </View>
            <View>
              <Text variant="heading">{post.authorName}</Text>
              <Text variant="caption">{new Date(post.createdAt).toLocaleDateString('pt-BR')}</Text>
            </View>
          </Row>
        </Pressable>
        {KIND_BADGE[post.kind] ? <Badge label={KIND_BADGE[post.kind]} color={colors.accent} bg={colors.accentSoft} /> : null}
      </Row>

      {post.body ? <Text variant="body">{post.body}</Text> : null}
      {post.mediaUrl ? (
        <Image source={{ uri: post.mediaUrl }} style={{ width: '100%', height: 200, borderRadius: radius.md, backgroundColor: colors.surfaceAlt }} resizeMode="cover" />
      ) : null}

      <Row gap={spacing.xl} style={{ marginTop: spacing.xs }}>
        <Pressable onPress={() => app.toggleLike(post.id)} hitSlop={8}>
          <Text variant="body" color={liked ? colors.accent : colors.textMuted}>{liked ? '❤️' : '🤍'} {post.likedBy.length}</Text>
        </Pressable>
        <Pressable onPress={() => setShowComments((v) => !v)} hitSlop={8}>
          <Text variant="body" color={colors.textMuted}>💬 {post.comments.length}</Text>
        </Pressable>
        {mine ? (
          <Pressable onPress={() => app.deletePost(post.id)} hitSlop={8}>
            <Text variant="body" color={colors.danger}>Excluir</Text>
          </Pressable>
        ) : (
          <Pressable onPress={() => app.block(post.authorId)} hitSlop={8}>
            <Text variant="body" color={colors.textFaint}>Bloquear</Text>
          </Pressable>
        )}
      </Row>

      {showComments ? (
        <View style={{ gap: spacing.sm, marginTop: spacing.sm, borderTopWidth: 1, borderTopColor: colors.border, paddingTop: spacing.sm }}>
          {post.comments.map((c) => (
            <View key={c.id}>
              <Text variant="label" color={colors.text}>{c.authorName}</Text>
              <Text variant="body" color={colors.textMuted}>{c.body}</Text>
            </View>
          ))}
          <Row gap={spacing.sm}>
            <View style={{ flex: 1 }}>
              <TextField value={comment} onChangeText={setComment} placeholder="Comentar…" />
            </View>
            <Pressable onPress={() => { if (comment.trim()) { app.addComment(post.id, comment.trim()); setComment(''); } }} hitSlop={8}>
              <Text variant="heading" color={colors.accent}>Enviar</Text>
            </Pressable>
          </Row>
        </View>
      ) : null}
    </Card>
  );
}
