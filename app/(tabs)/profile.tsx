import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { Screen, Text, Card, Row, Button, Badge } from '@/components/ui';
import { ListItem } from '@/components/forms';
import { useTheme } from '@/theme/ThemeProvider';
import { useStore } from '@/data/store';
import { useApp } from '@/data/appStore';
import { t } from '@/i18n';

/** Perfil (§53). Public identity + private stats. Private data stays private (§54). */
export default function ProfileScreen() {
  const { colors, spacing } = useTheme();
  const router = useRouter();
  const store = useStore();
  const app = useApp();
  const strings = t();
  const profile = app.profile;
  const workoutCount = store.completedSessions().length;

  return (
    <Screen scroll>
      <Row gap={spacing.lg} style={{ marginBottom: spacing.lg }}>
        <View style={{ width: 72, height: 72, borderRadius: 36, backgroundColor: colors.accentSoft, alignItems: 'center', justifyContent: 'center' }}>
          <Text variant="title" color={colors.accent}>{(profile.name || 'G').charAt(0)}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Row gap={spacing.sm} style={{ alignItems: 'center' }}>
            <Text variant="title">{profile.name || 'Você'}</Text>
            {app.isPro() ? <Badge label="PRO" color={colors.onAccent} bg={colors.accent} /> : null}
          </Row>
          <Text variant="body" color={colors.textMuted}>@{profile.username}</Text>
          {profile.bio ? <Text variant="body" color={colors.textMuted}>{profile.bio}</Text> : null}
        </View>
      </Row>

      <Card>
        <Row style={{ justifyContent: 'space-around' }}>
          <Stat value={String(workoutCount)} label={strings.profile.workouts} />
          <Stat value={`🔥 ${store.streak()}`} label={strings.profile.streak} />
          <Stat value={String(app.followersOf(app.currentUserId).length)} label={strings.profile.followers} />
          <Stat value={String(app.followingOf(app.currentUserId).length)} label={strings.profile.following} />
        </Row>
      </Card>

      <Row gap={spacing.md} style={{ marginTop: spacing.lg }}>
        <Button title={strings.profile.edit} variant="secondary" size="md" style={{ flex: 1 }} onPress={() => router.push('/profile/edit')} />
        {!app.isPro() ? <Button title="✨ PRO" size="md" style={{ flex: 1 }} onPress={() => router.push('/pro')} /> : null}
      </Row>

      <Card style={{ marginTop: spacing.lg }}>
        <ListItem title="🧠 Coach" subtitle="Insights e plano inteligente" onPress={() => router.push('/coach')} />
        <ListItem title="Indicações" subtitle={`${app.referralProgress().confirmed}/${app.referralProgress().required} confirmadas`} onPress={() => router.push('/referrals')} />
        <ListItem title="Peso corporal" onPress={() => router.push('/body/weight')} />
        <ListItem title="Notificações" onPress={() => router.push('/notifications')} />
        <ListItem title={strings.profile.settings} onPress={() => router.push('/settings')} />
        <ListItem title="Administração" subtitle="Área protegida" onPress={() => router.push('/admin')} />
      </Card>

      <Text variant="caption" color={colors.textFaint} style={{ marginTop: spacing.xl }}>
        {strings.disclaimer}
      </Text>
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
