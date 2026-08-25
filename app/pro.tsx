import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { Screen, Text, Card, Button, Row, Badge } from '@/components/ui';
import { useTheme } from '@/theme/ThemeProvider';
import { useApp } from '@/data/appStore';
import { getPaymentProvider, type Plan } from '@/services/payments';
import { isDemoMode } from '@/config/env';
import { track } from '@/services/analytics';

const BENEFITS = [
  'Plano de treino personalizado',
  'Adaptação inteligente dos treinos',
  'Análises e relatórios avançados',
  'Planejamento alimentar',
  'Exportação em PDF',
  'Recursos exclusivos',
];

/** PRO paywall (§79). Prices load dynamically; no dark patterns. */
export default function ProScreen() {
  const { colors, spacing } = useTheme();
  const router = useRouter();
  const app = useApp();
  const provider = getPaymentProvider();
  const [plans, setPlans] = useState<Plan[]>([]);
  const [message, setMessage] = useState<string>();

  useEffect(() => {
    track('paywall_viewed');
    provider.listPlans().then(setPlans);
  }, []);

  const buy = async (plan: Plan) => {
    const res = await provider.purchase(plan.id);
    if (res.ok) {
      app.setTier('pro');
      track('subscription_purchased');
      router.back();
    } else {
      setMessage(res.message);
    }
  };

  if (app.isPro()) {
    return (
      <Screen scroll>
        <View style={{ alignItems: 'center', gap: spacing.md, marginTop: spacing.xxl }}>
          <Text variant="display">✨</Text>
          <Text variant="title">Você é PRO</Text>
          <Text variant="body" color={colors.textMuted} center>Aproveite todos os recursos premium do FitTrack.</Text>
          <Button title="Gerenciar assinatura" variant="secondary" onPress={() => setMessage('Gerenciamento de assinatura será aberto na loja/portal do provedor.')} />
          {message ? <Text variant="caption" center>{message}</Text> : null}
        </View>
      </Screen>
    );
  }

  return (
    <Screen scroll>
      <Text variant="title">Evolua com um plano criado para você</Text>
      <Card style={{ marginTop: spacing.lg, gap: spacing.sm }}>
        {BENEFITS.map((b) => (
          <Row key={b} gap={spacing.sm}>
            <Text color={colors.success}>✓</Text>
            <Text variant="body">{b}</Text>
          </Row>
        ))}
      </Card>

      <View style={{ height: spacing.lg }} />
      {plans.map((p) => (
        <Card key={p.id} style={{ marginBottom: spacing.sm }}>
          <Row style={{ justifyContent: 'space-between', alignItems: 'center' }}>
            <View>
              <Text variant="heading">{p.title}</Text>
              <Text variant="caption">{p.priceLabel}</Text>
            </View>
            <Button title="Assinar" size="md" onPress={() => buy(p)} />
          </Row>
        </Card>
      ))}

      {message ? (
        <Card style={{ marginTop: spacing.md, borderColor: colors.warning }}>
          <Text variant="body" color={colors.warning}>{message}</Text>
          {isDemoMode() ? (
            <Button title="Ativar PRO demo (30 dias)" variant="ghost" size="md" style={{ marginTop: spacing.sm }} onPress={() => { app.setTier('pro', 30); router.back(); }} />
          ) : null}
        </Card>
      ) : null}

      <Text variant="caption" color={colors.textFaint} style={{ marginTop: spacing.lg }}>
        Preços exibidos são exemplos e serão carregados dinamicamente do provedor de pagamento em produção.
      </Text>
    </Screen>
  );
}
