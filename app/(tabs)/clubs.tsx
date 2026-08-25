import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Screen, Text, Card, Row, Chip, Button, Badge, EmptyState } from '@/components/ui';
import { TextField } from '@/components/forms';
import { useTheme } from '@/theme/ThemeProvider';
import { useApp } from '@/data/appStore';
import type { Club } from '@/data/appTypes';
import { t } from '@/i18n';

const CATEGORIES = ['hipertrofia', 'corrida', 'emagrecimento', 'musculacao'];

/** Clubes (§45). Explore/mine, search, filters, join, create. */
export default function ClubsScreen() {
  const { colors, spacing } = useTheme();
  const router = useRouter();
  const app = useApp();
  const strings = t();
  const [tab, setTab] = useState<'explore' | 'mine'>('explore');
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<string | null>(null);

  const clubs = tab === 'mine' ? app.myClubs() : app.searchClubs(query, category ?? undefined);

  return (
    <Screen scroll>
      <Row style={{ justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.md }}>
        <Text variant="title">{strings.tabs.clubs}</Text>
        <Pressable onPress={() => router.push('/club/new')} hitSlop={8}>
          <Text variant="body" color={colors.accent} weight="600">+ Criar</Text>
        </Pressable>
      </Row>

      <Row gap={spacing.sm} style={{ marginBottom: spacing.md }}>
        <Chip label={strings.clubs.explore} active={tab === 'explore'} onPress={() => setTab('explore')} />
        <Chip label={strings.clubs.mine} active={tab === 'mine'} onPress={() => setTab('mine')} />
      </Row>

      {tab === 'explore' ? (
        <>
          <TextField value={query} onChangeText={setQuery} placeholder="Buscar clubes…" />
          <Row gap={spacing.sm} style={{ flexWrap: 'wrap', marginTop: spacing.sm, marginBottom: spacing.md }}>
            <Chip label="Todos" active={!category} onPress={() => setCategory(null)} />
            {CATEGORIES.map((c) => <Chip key={c} label={c} active={category === c} onPress={() => setCategory(c)} />)}
          </Row>
        </>
      ) : null}

      {clubs.length === 0 ? (
        <EmptyState icon="🏆" title={strings.clubs.join} hint={strings.clubs.joinHint} action={<Button title={strings.clubs.create} variant="secondary" onPress={() => router.push('/club/new')} />} />
      ) : (
        clubs.map((club) => <ClubRow key={club.id} club={club} onOpen={() => router.push(`/club/${club.id}`)} />)
      )}
    </Screen>
  );
}

function ClubRow({ club, onOpen }: { club: Club; onOpen: () => void }) {
  const { colors, spacing } = useTheme();
  const app = useApp();
  const member = app.isMember(club.id);
  return (
    <Pressable onPress={onOpen}>
      <Card style={{ marginBottom: spacing.sm, gap: spacing.xs }}>
        <Row style={{ justifyContent: 'space-between' }}>
          <Text variant="heading">{club.name}</Text>
          <Badge label={club.category} />
        </Row>
        <Text variant="body" color={colors.textMuted}>{club.description}</Text>
        <Row style={{ justifyContent: 'space-between', marginTop: spacing.xs }}>
          <Text variant="caption">{app.membersOf(club.id).length} membros{club.isPrivate ? ' · privado' : ''}</Text>
          <Button title={member ? 'Sair' : 'Entrar'} variant={member ? 'ghost' : 'secondary'} size="md" onPress={() => (member ? app.leaveClub(club.id) : app.joinClub(club.id))} />
        </Row>
      </Card>
    </Pressable>
  );
}
