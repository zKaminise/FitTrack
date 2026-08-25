import { useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { Screen, Text, Button, Row, Card } from '@/components/ui';
import { TextField, OptionGroup, Stepper, ProgressBar, Toggle } from '@/components/forms';
import { useTheme } from '@/theme/ThemeProvider';
import { useApp } from '@/data/appStore';
import {
  GOAL_OPTIONS, EXPERIENCE_OPTIONS, LOCATION_OPTIONS, EQUIPMENT_OPTIONS,
  MUSCLE_OPTIONS, GENDER_OPTIONS, NUTRITION_GOAL_OPTIONS, MEAL_OPTIONS, ONBOARDING_STEP_COUNT,
} from '@/features/onboarding/steps';
import { t } from '@/i18n';

/**
 * Onboarding (§6–9). Conversational, one topic per step, with progress, back,
 * partial persistence (every change writes to the store) and resume-from-step.
 */
export default function OnboardingScreen() {
  const { colors, spacing } = useTheme();
  const router = useRouter();
  const app = useApp();
  const d = app.onboarding.data;
  const [step, setStep] = useState(app.onboarding.stepIndex);

  const set = app.setOnboardingData;
  const go = (next: number) => {
    const clamped = Math.max(0, Math.min(ONBOARDING_STEP_COUNT - 1, next));
    setStep(clamped);
    app.setOnboardingStep(clamped);
  };

  const finish = () => {
    app.completeOnboarding();
    router.replace('/(tabs)/workouts');
  };

  const titles = [
    'Bem-vindo(a) à FitTrack',
    'Qual é o seu objetivo principal?',
    'Conte um pouco sobre você',
    'Qual sua experiência com musculação?',
    'Onde você treina?',
    'Quais equipamentos você tem?',
    'Quantos dias por semana quer treinar?',
    'Quanto tempo por treino?',
    'O que você quer priorizar?',
    'Alguma restrição? (opcional)',
    'Sobre alimentação',
    'Alguém indicou você?',
  ];

  return (
    <Screen scroll contentStyle={{ flexGrow: 1, gap: spacing.lg }}>
      <View style={{ gap: spacing.sm }}>
        <Row style={{ justifyContent: 'space-between' }}>
          <Text variant="caption">Passo {step + 1} de {ONBOARDING_STEP_COUNT}</Text>
        </Row>
        <ProgressBar value={(step + 1) / ONBOARDING_STEP_COUNT} />
      </View>

      <Text variant="title">{titles[step]}</Text>

      <View style={{ flex: 1, gap: spacing.lg }}>
        {step === 0 && (
          <Text variant="body" color={colors.textMuted}>
            Vamos montar seu perfil para sugerir o melhor caminho. Leva menos de 2 minutos e você pode alterar depois.
          </Text>
        )}

        {step === 1 && (
          <OptionGroup options={GOAL_OPTIONS} value={d.goalPrimary ?? null} onChange={(v) => set({ goalPrimary: v as string })} />
        )}

        {step === 2 && (
          <View style={{ gap: spacing.md }}>
            <Row gap={spacing.md}>
              <View style={{ flex: 1 }}>
                <TextField label="Altura (cm)" keyboardType="numeric" value={d.heightCm ? String(d.heightCm) : ''} onChangeText={(v) => set({ heightCm: Number(v) || undefined })} />
              </View>
              <View style={{ flex: 1 }}>
                <TextField label="Peso (kg)" keyboardType="numeric" value={d.weightKg ? String(d.weightKg) : ''} onChangeText={(v) => set({ weightKg: Number(v.replace(',', '.')) || undefined })} />
              </View>
            </Row>
            <Text variant="label">Gênero (para cálculos)</Text>
            <OptionGroup options={GENDER_OPTIONS} value={d.gender ?? null} onChange={(v) => set({ gender: v as string })} />
          </View>
        )}

        {step === 3 && (
          <OptionGroup options={EXPERIENCE_OPTIONS} value={d.experience ?? null} onChange={(v) => set({ experience: v as string })} />
        )}

        {step === 4 && (
          <OptionGroup options={LOCATION_OPTIONS} value={d.location ?? null} onChange={(v) => set({ location: v as string })} />
        )}

        {step === 5 && (
          <OptionGroup multi options={EQUIPMENT_OPTIONS} value={(d.equipment ?? []) as any} onChange={(v) => set({ equipment: v as string[] })} />
        )}

        {step === 6 && (
          <View style={{ alignItems: 'center', gap: spacing.md }}>
            <Stepper value={d.daysPerWeek ?? 4} min={1} max={7} onChange={(n) => set({ daysPerWeek: n })} suffix="dias" />
          </View>
        )}

        {step === 7 && (
          <View style={{ alignItems: 'center', gap: spacing.md }}>
            <Stepper value={d.minutesPerSession ?? 60} min={20} max={120} step={5} onChange={(n) => set({ minutesPerSession: n })} suffix="min" />
          </View>
        )}

        {step === 8 && (
          <View style={{ gap: spacing.md }}>
            <Text variant="label">Músculos prioritários</Text>
            <OptionGroup multi options={MUSCLE_OPTIONS} value={(d.priorityMuscles ?? []) as any} onChange={(v) => set({ priorityMuscles: v as string[] })} />
            <Toggle label="Tenho interesse em cardio" value={!!d.wantsCardio} onValueChange={(v) => set({ wantsCardio: v })} />
          </View>
        )}

        {step === 9 && (
          <View style={{ gap: spacing.md }}>
            <TextField label="Restrições ou orientações (opcional)" multiline value={d.restrictions ?? ''} onChangeText={(v) => set({ restrictions: v })} placeholder="Ex.: evitar impacto no joelho" style={{ minHeight: 90 }} />
            <Text variant="caption">{t().disclaimer}</Text>
          </View>
        )}

        {step === 10 && (
          <View style={{ gap: spacing.md }}>
            <Text variant="label">Objetivo nutricional</Text>
            <OptionGroup options={NUTRITION_GOAL_OPTIONS} value={d.nutritionGoal ?? null} onChange={(v) => set({ nutritionGoal: v as string })} />
            <Text variant="label">Quais refeições você faz?</Text>
            <OptionGroup multi options={MEAL_OPTIONS} value={(d.meals ?? []) as any} onChange={(v) => set({ meals: v as string[] })} />
          </View>
        )}

        {step === 11 && (
          <View style={{ gap: spacing.md }}>
            <TextField label="Código de indicação (opcional)" autoCapitalize="none" value={d.referralCodeUsed ?? ''} onChangeText={(v) => set({ referralCodeUsed: v })} placeholder="ex.: gabriel" />
            <Card style={{ gap: spacing.xs }}>
              <Text variant="heading">Tudo pronto!</Text>
              <Text variant="body" color={colors.textMuted}>
                Objetivo: {GOAL_OPTIONS.find((g) => g.value === d.goalPrimary)?.label ?? '—'} · {d.daysPerWeek ?? '—'}x/semana · {d.minutesPerSession ?? '—'} min
              </Text>
            </Card>
          </View>
        )}
      </View>

      <Row gap={spacing.md} style={{ marginTop: spacing.lg }}>
        {step > 0 ? <Button title="Voltar" variant="secondary" size="md" style={{ flex: 1 }} onPress={() => go(step - 1)} /> : null}
        {step < ONBOARDING_STEP_COUNT - 1 ? (
          <Button title="Continuar" style={{ flex: 2 }} onPress={() => go(step + 1)} />
        ) : (
          <Button title="Concluir" style={{ flex: 2 }} onPress={finish} />
        )}
      </Row>
    </Screen>
  );
}
