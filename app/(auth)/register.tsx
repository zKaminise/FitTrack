import { useState } from 'react';
import { View } from 'react-native';
import { Link, useRouter } from 'expo-router';
import { Screen, Text, Button, Row } from '@/components/ui';
import { TextField } from '@/components/forms';
import { useTheme } from '@/theme/ThemeProvider';
import { useAuth } from '@/auth/AuthProvider';
import { AUTH_ERRORS } from '@/auth/types';
import { isStrongEnough, isValidEmail } from '@/auth/validation';

export default function RegisterScreen() {
  const { colors, spacing } = useTheme();
  const router = useRouter();
  const { signUp } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState<string>();
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    setError(undefined);
    if (!name || !email || !password) return setError(AUTH_ERRORS.required);
    if (!isValidEmail(email)) return setError(AUTH_ERRORS.invalidEmail);
    if (!isStrongEnough(password)) return setError(AUTH_ERRORS.weakPassword);
    if (password !== confirm) return setError(AUTH_ERRORS.mismatch);
    setLoading(true);
    const res = await signUp({ name, email, password });
    setLoading(false);
    if (!res.ok) setError(res.error);
    else router.replace('/(onboarding)');
  };

  return (
    <Screen scroll contentStyle={{ flexGrow: 1, justifyContent: 'center', gap: spacing.lg }}>
      <Text variant="title">Criar conta</Text>
      <TextField label="Nome" value={name} onChangeText={setName} placeholder="Seu nome" />
      <TextField label="E-mail" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" placeholder="voce@email.com" />
      <TextField label="Senha" value={password} onChangeText={setPassword} secureTextEntry hint="Mínimo de 8 caracteres" />
      <TextField label="Confirmar senha" value={confirm} onChangeText={setConfirm} secureTextEntry error={error} />
      <Button title="Criar conta" loading={loading} onPress={submit} />
      <Row style={{ justifyContent: 'center', gap: 4 }}>
        <Text variant="body" color={colors.textMuted}>Já tem conta?</Text>
        <Link href="/(auth)/login">
          <Text variant="body" color={colors.accent} weight="600">Entrar</Text>
        </Link>
      </Row>
    </Screen>
  );
}
