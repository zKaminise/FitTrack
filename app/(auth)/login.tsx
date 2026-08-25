import { useState } from 'react';
import { View } from 'react-native';
import { Link, useRouter } from 'expo-router';
import { Screen, Text, Button, Row } from '@/components/ui';
import { TextField } from '@/components/forms';
import { useTheme } from '@/theme/ThemeProvider';
import { useAuth } from '@/auth/AuthProvider';
import { isDemoMode } from '@/config/env';

export default function LoginScreen() {
  const { colors, spacing } = useTheme();
  const router = useRouter();
  const { signIn, signInWithGoogle } = useAuth();
  const [email, setEmail] = useState(isDemoMode() ? 'demo@fittrack.app' : '');
  const [password, setPassword] = useState(isDemoMode() ? 'demo1234' : '');
  const [error, setError] = useState<string>();
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    setError(undefined);
    setLoading(true);
    const res = await signIn(email, password);
    setLoading(false);
    if (!res.ok) setError(res.error);
    else router.replace('/(tabs)/workouts');
  };

  const google = async () => {
    setError(undefined);
    const res = await signInWithGoogle();
    if (!res.ok) setError(res.error);
    else router.replace('/(tabs)/workouts');
  };

  return (
    <Screen scroll contentStyle={{ flexGrow: 1, justifyContent: 'center', gap: spacing.lg }}>
      <View style={{ alignItems: 'center', marginBottom: spacing.xl }}>
        <Text variant="display" color={colors.accent}>▲</Text>
        <Text variant="title">FitTrack</Text>
        <Text variant="body" color={colors.textMuted}>Seu treino de hoje, sua evolução.</Text>
      </View>

      <TextField label="E-mail" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" placeholder="voce@email.com" />
      <TextField label="Senha" value={password} onChangeText={setPassword} secureTextEntry placeholder="••••••••" error={error} />

      <Button title="Entrar" loading={loading} onPress={submit} />
      <Button title="Entrar com Google" variant="secondary" onPress={google} />

      <Row style={{ justifyContent: 'center', gap: 4, marginTop: spacing.md }}>
        <Text variant="body" color={colors.textMuted}>Não tem conta?</Text>
        <Link href="/(auth)/register">
          <Text variant="body" color={colors.accent} weight="600">Cadastre-se</Text>
        </Link>
      </Row>
      <Link href="/(auth)/forgot-password" style={{ alignSelf: 'center' }}>
        <Text variant="body" color={colors.textMuted}>Esqueci minha senha</Text>
      </Link>

      {isDemoMode() ? (
        <Text variant="caption" center style={{ marginTop: spacing.lg }}>
          Modo demo: use demo@fittrack.app / demo1234
        </Text>
      ) : null}
    </Screen>
  );
}
