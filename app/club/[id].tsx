import { useState } from 'react';
import { View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Screen, Text, Card, Row, Button, Badge, Chip, EmptyState } from '@/components/ui';
import { ProgressBar , TextField } from '@/components/forms';
import { PostCard } from '@/components/PostCard';
import { useTheme } from '@/theme/ThemeProvider';
import { useApp } from '@/data/appStore';
import { useStore } from '@/data/store';
import { daysBetween } from '@/domain/scheduling/dateUtils';
import type { ClubChallenge } from '@/data/appTypes';

/** Club detail (§46–47): feed, members, join/leave. Challenges/rankings ready. */
export default function ClubDetailScreen() {
  const { colors, spacing } = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const app = useApp();
  const router = useRouter();
  const [tab, setTab] = useState<'feed' | 'members' | 'challenges'>('feed');
  const [post, setPost] = useState('');

  const club = app.clubs.find((c) => c.id === id);
  if (!club) return <Screen><EmptyState title="Clube não encontrado" /></Screen>;

  const member = app.isMember(club.id);
  const posts = app.postsForClub(club.id);
  const members = app.membersOf(club.id);

  return (
    <Screen scroll>
      <Text variant="title">{club.name}</Text>
      <Text variant="body" color={colors.textMuted} style={{ marginVertical: spacing.sm }}>{club.description}</Text>
      <Row gap={spacing.sm}>
        <Badge label={club.category} color={colors.accent} bg={colors.accentSoft} />
        <Badge label={`${members.length} membros`} />
        {club.isPrivate ? <Badge label="Privado" /> : null}
      </Row>

      <Button
        title={member ? 'Sair do clube' : 'Entrar no clube'}
        variant={member ? 'ghost' : 'primary'}
        style={{ marginTop: spacing.md }}
        onPress={() => (member ? app.leaveClub(club.id) : app.joinClub(club.id))}
      />

      {club.rules ? (
        <Card style={{ marginTop: spacing.md }}>
          <Text variant="label">REGRAS</Text>
          <Text variant="body" color={colors.textMuted}>{club.rules}</Text>
        </Card>
      ) : null}

      <Row gap={spacing.sm} style={{ marginTop: spacing.lg, marginBottom: spacing.md }}>
        <Chip label="Feed" active={tab === 'feed'} onPress={() => setTab('feed')} />
        <Chip label="Desafios" active={tab === 'challenges'} onPress={() => setTab('challenges')} />
        <Chip label="Membros" active={tab === 'members'} onPress={() => setTab('members')} />
      </Row>

      {tab === 'feed' ? (
        <>
          {member ? (
            <Row gap={spacing.sm} style={{ marginBottom: spacing.md }}>
              <View style={{ flex: 1 }}>
                <TextField value={post} onChangeText={setPost} placeholder="Publicar no clube…" />
              </View>
              <Button title="Postar" size="md" onPress={() => { if (post.trim()) { app.createPost(post.trim(), 'text', { clubId: club.id, visibility: 'club' }); setPost(''); } }} />
            </Row>
          ) : null}
          {posts.length ? posts.map((p) => <PostCard key={p.id} post={p} />) : <EmptyState icon="📭" title="Sem publicações ainda" />}
        </>
      ) : tab === 'members' ? (
        members.map((m) => (
          <Row key={m.userId} style={{ justifyContent: 'space-between', paddingVertical: spacing.sm }}>
            <Text variant="body">{m.userName}</Text>
            <Badge label={m.role} />
          </Row>
        ))
      ) : (
        <ChallengesTab clubId={club.id} isMember={member} onCreate={() => router.push(`/club/challenge-new?clubId=${club.id}`)} />
      )}
    </Screen>
  );
}

const METRIC_LABEL: Record<string, string> = { workouts: 'treinos', checkins: 'check-ins', streak: 'sequência', frequency: 'frequência' };

function ChallengesTab({ clubId, isMember, onCreate }: { clubId: string; isMember: boolean; onCreate: () => void }) {
  const { colors, spacing } = useTheme();
  const app = useApp();
  const store = useStore();
  const challenges = app.challengesForClub(clubId);

  // Current user's real workout count within a challenge window (§28 metric=workouts).
  const myWorkouts = (c: ClubChallenge) =>
    store.completedSessions().filter((s) => daysBetween(c.startDate, s.date) >= 0 && daysBetween(s.date, c.endDate) >= 0).length;

  return (
    <View style={{ gap: spacing.md }}>
      {isMember ? <Button title="+ Criar desafio" variant="secondary" size="md" onPress={onCreate} /> : null}
      {challenges.length === 0 ? (
        <EmptyState icon="🏁" title="Nenhum desafio" hint="Crie um desafio para engajar o clube." />
      ) : (
        challenges.map((c) => {
          const ranking = app.participantsOf(c.id);
          const inIt = app.isInChallenge(c.id);
          const mine = myWorkouts(c);
          return (
            <Card key={c.id} style={{ gap: spacing.sm }}>
              <Row style={{ justifyContent: 'space-between' }}>
                <Text variant="heading">{c.name}</Text>
                <Badge label={c.status === 'active' ? 'Ativo' : 'Encerrado'} color={c.status === 'active' ? colors.success : colors.textMuted} />
              </Row>
              <Text variant="caption">{c.description}</Text>
              <Text variant="caption">Meta: {c.goal} {METRIC_LABEL[c.metric]} · {c.startDate} → {c.endDate}</Text>

              {inIt ? (
                <View style={{ gap: 4 }}>
                  <Row style={{ justifyContent: 'space-between' }}>
                    <Text variant="label">Seu progresso</Text>
                    <Text variant="label" color={colors.accent}>{mine}/{c.goal}</Text>
                  </Row>
                  <ProgressBar value={c.goal ? mine / c.goal : 0} />
                  <Button title="Atualizar meu progresso" variant="ghost" size="md" onPress={() => app.setChallengeProgress(c.id, mine)} />
                </View>
              ) : isMember ? (
                <Button title="Entrar no desafio" size="md" onPress={() => { app.joinChallenge(c.id); app.setChallengeProgress(c.id, mine); }} />
              ) : null}

              {/* Ranking (§28) */}
              <Text variant="label" style={{ marginTop: spacing.sm }}>RANKING</Text>
              {ranking.map((p, i) => (
                <Row key={p.userId} style={{ justifyContent: 'space-between' }}>
                  <Text variant="body">{i + 1}. {p.userName}</Text>
                  <Text variant="body" color={colors.textMuted}>{p.progress}/{c.goal}</Text>
                </Row>
              ))}
            </Card>
          );
        })
      )}
    </View>
  );
}
