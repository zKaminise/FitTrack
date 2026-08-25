import { useState } from 'react';
import { useRouter } from 'expo-router';
import { Screen, Text, Button } from '@/components/ui';
import { TextField } from '@/components/forms';
import { useTheme } from '@/theme/ThemeProvider';
import { useAuth } from '@/auth/AuthProvider';

export default function ForgotPasswordScreen() {
  const { colors, spacing } = useTheme();
  const router = useRouter();
  const { resetPassword } = useAuth();
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState<string>();
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    setLoading(true);
    const res = await resetPassword(email);
    setLoading(false);
    setMessage(res.message);
  };

  return (
    <Screen scroll contentStyle={{ flexGrow: 1, justifyContent: 'center', gap: spacing.lg }}>
      <Text variant="title">Recuperar senha</Text>
      <Text variant="body" color={colors.textMuted}>
        Informe seu e-mail e enviaremos instruções para redefinir sua senha.
      </Text>
      <TextField label="E-mail" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" />
      <Button title="Enviar instruções" loading={loading} onPress={submit} />
      {message ? <Text variant="body" color={colors.success} center>{message}</Text> : null}
      <Button title="Voltar ao login" variant="ghost" size="md" onPress={() => router.replace('/(auth)/login')} />
    </Screen>
  );
}
