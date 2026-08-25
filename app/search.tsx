import { useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Screen, Text, Card, Row, Chip, Badge } from '@/components/ui';
import { TextField } from '@/components/forms';
import { useTheme } from '@/theme/ThemeProvider';
import { useApp } from '@/data/appStore';
import { allExercises } from '@/data/exerciseRegistry';
import { MUSCLE_LABELS } from '@/i18n/labels';

type Scope = 'exercises' | 'users' | 'clubs';

/** Global search (§58): exercises, users, clubs. Foods searchable via meals. */
export default function SearchScreen() {
  const { colors, spacing } = useTheme();
  const router = useRouter();
  const app = useApp();
  const [scope, setScope] = useState<Scope>('exercises');
  const [q, setQ] = useState('');

  const results = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (scope === 'exercises') return allExercises().filter((e) => !s || e.name.toLowerCase().includes(s)).slice(0, 30);
    if (scope === 'users') return app.searchUsers(q);
    return app.searchClubs(q);
  }, [scope, q, app]);

  return (
    <Screen>
      <Text variant="title" style={{ marginBottom: spacing.md }}>Buscar</Text>
      <Row gap={spacing.sm} style={{ marginBottom: spacing.md }}>
        <Chip label="Exercícios" active={scope === 'exercises'} onPress={() => setScope('exercises')} />
        <Chip label="Pessoas" active={scope === 'users'} onPress={() => setScope('users')} />
        <Chip label="Clubes" active={scope === 'clubs'} onPress={() => setScope('clubs')} />
      </Row>
      <TextField value={q} onChangeText={setQ} placeholder="Digite para buscar…" autoFocus />
      <View style={{ height: spacing.md }} />
      {(results as any[]).map((item: any) => {
        if (scope === 'exercises') {
          return (
            <Pressable key={item.id} onPress={() => router.push(`/exercise/${item.id}`)}>
              <Card style={{ marginBottom: spacing.sm }}>
                <Row style={{ justifyContent: 'space-between' }}>
                  <Text variant="heading">{item.name}</Text>
                  <Badge label={MUSCLE_LABELS[item.primaryMuscle as keyof typeof MUSCLE_LABELS]} />
                </Row>
              </Card>
            </Pressable>
          );
        }
        if (scope === 'users') {
          return (
            <Pressable key={item.userId} onPress={() => router.push(`/user/${item.userId}`)}>
              <Card style={{ marginBottom: spacing.sm }}>
                <Text variant="heading">{item.name}</Text>
                <Text variant="caption">@{item.username}</Text>
              </Card>
            </Pressable>
          );
        }
        return (
          <Pressable key={item.id} onPress={() => router.push(`/club/${item.id}`)}>
            <Card style={{ marginBottom: spacing.sm }}>
              <Text variant="heading">{item.name}</Text>
              <Text variant="caption">{item.description}</Text>
            </Card>
          </Pressable>
        );
      })}
    </Screen>
  );
}
