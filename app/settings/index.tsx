import { useState } from 'react';
import { Alert, Platform, Pressable, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Screen, Text, Card, Row, Button } from '@/components/ui';
import { ListItem, Toggle } from '@/components/forms';
import { useTheme, type ThemePreference } from '@/theme/ThemeProvider';
import { useStore } from '@/data/store';
import { useApp } from '@/data/appStore';
import { useAuth } from '@/auth/AuthProvider';
import { useLocale } from '@/i18n/LocaleProvider';
import { LOCALE_OPTIONS } from '@/i18n';

/** Settings (§55). Account, subscription, training, appearance, notifications,
 *  integrations, support, legal, security. */
export default function SettingsScreen() {
  const { colors, spacing, preference, setPreference } = useTheme();
  const router = useRouter();
  const store = useStore();
  const app = useApp();
  const auth = useAuth();
  const { preference: localePref, setPreference: setLocalePref } = useLocale();
  const s = store.settings;

  const confirmDelete = () => {
    // Deletion is irreversible — always confirm (§62 LGPD).
    if (Platform.OS === 'web') {
      // Alert on web only shows a message; use window.confirm for a real gate.
       
      if (typeof window !== 'undefined' && window.confirm('Excluir sua conta? Esta ação é irreversível.')) {
        auth.deleteAccount();
      }
    } else {
      Alert.alert('Excluir conta', 'Esta ação é irreversível.', [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Excluir', style: 'destructive', onPress: () => auth.deleteAccount() },
      ]);
    }
  };

  return (
    <Screen scroll>
      <Section title="Conta">
        <ListItem title="Editar perfil" onPress={() => router.push('/profile/edit')} />
        <ListItem title="Privacidade" subtitle={app.profile.isPrivate ? 'Conta privada' : 'Conta pública'} onPress={() => router.push('/profile/edit')} />
        <ListItem title="Excluir conta" danger onPress={confirmDelete} />
      </Section>

      <Section title="Assinatura">
        <ListItem title="FitTrack PRO" subtitle={app.isPro() ? 'Ativo' : 'Gratuito'} onPress={() => router.push('/pro')} />
      </Section>

      <Section title="Treinos">
        <SegRow label="Unidade de peso" options={[{ v: 'kg', l: 'KG' }, { v: 'lb', l: 'LB' }]} value={s.weightUnit} onChange={(v) => store.updateSettings({ weightUnit: v as 'kg' | 'lb' })} />
        <Toggle label="Iniciar timer automaticamente" value={s.autoStartTimer} onValueChange={(v) => store.updateSettings({ autoStartTimer: v })} />
        <Toggle label="Vibração (feedback tátil)" value={s.haptics} onValueChange={(v) => store.updateSettings({ haptics: v })} />
        <Toggle label="Sons" value={s.sounds} onValueChange={(v) => store.updateSettings({ sounds: v })} />
        <SegRow label="Treino perdido" options={[{ v: 'keep_calendar', l: 'Manter' }, { v: 'shift_cycle', l: 'Deslocar' }]} value={s.missedBehavior} onChange={(v) => store.updateSettings({ missedBehavior: v as any })} />
      </Section>

      <Section title="Aparência">
        <SegRow label="Tema" options={[{ v: 'system', l: 'Sistema' }, { v: 'light', l: 'Claro' }, { v: 'dark', l: 'Escuro' }]} value={preference} onChange={(v) => setPreference(v as ThemePreference)} />
      </Section>

      <Section title="Idioma">
        <SegRow label="Idioma" options={LOCALE_OPTIONS.map((o) => ({ v: o.value, l: o.label }))} value={localePref} onChange={(v) => setLocalePref(v as any)} />
      </Section>

      <Section title="Integrações">
        <ListItem title="Apple Health, Health Connect, Strava, Garmin" subtitle="Ver status" onPress={() => router.push('/settings/integrations')} />
      </Section>

      <Section title="Suporte">
        <ListItem title="Reportar problema" onPress={() => router.push('/legal/support')} />
        <ListItem title="Sugerir funcionalidade" onPress={() => router.push('/legal/support')} />
      </Section>

      <Section title="Legal">
        <ListItem title="Termos de Uso" onPress={() => router.push('/legal/terms')} />
        <ListItem title="Política de Privacidade" onPress={() => router.push('/legal/privacy')} />
        <ListItem title="Política de Comunidade" onPress={() => router.push('/legal/community')} />
      </Section>

      <Section title="Segurança">
        <ListItem title="Usuários bloqueados" onPress={() => router.push('/settings/blocked')} />
        <ListItem title="Sair" danger onPress={() => auth.signOut()} />
      </Section>

      <Text variant="caption" color={colors.textFaint} style={{ marginTop: spacing.lg }}>
        FitTrack · versão 1.0.0
      </Text>
    </Screen>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  const { spacing } = useTheme();
  return (
    <View style={{ marginBottom: spacing.lg }}>
      <Text variant="label" style={{ marginBottom: spacing.xs }}>{title.toUpperCase()}</Text>
      <Card>{children}</Card>
    </View>
  );
}

function SegRow({ label, options, value, onChange }: { label: string; options: { v: string; l: string }[]; value: string; onChange: (v: string) => void }) {
  const { colors, spacing, radius } = useTheme();
  return (
    <Row style={{ justifyContent: 'space-between', paddingVertical: spacing.sm }}>
      <Text variant="body">{label}</Text>
      <Row gap={spacing.xs}>
        {options.map((o) => {
          const on = o.v === value;
          return (
            <Pressable key={o.v} onPress={() => onChange(o.v)} style={{ paddingVertical: 6, paddingHorizontal: spacing.md, borderRadius: radius.sm, backgroundColor: on ? colors.accent : colors.surfaceAlt }}>
              <Text variant="label" color={on ? colors.onAccent : colors.textMuted}>{o.l}</Text>
            </Pressable>
          );
        })}
      </Row>
    </Row>
  );
}
