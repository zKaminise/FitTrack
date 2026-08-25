import { useMemo, useState } from 'react';
import { FlatList, Pressable, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Screen, Text, Card, Button, Row } from '@/components/ui';
import { TextField, Stepper } from '@/components/forms';
import { useTheme } from '@/theme/ThemeProvider';
import { useApp } from '@/data/appStore';
import type { Food } from '@/data/appTypes';
import { todayISO } from '@/domain/scheduling/dateUtils';

/** Add food to a meal (§50): search seed DB, pick quantity, or create custom. */
export default function AddFoodScreen() {
  const { colors, spacing } = useTheme();
  const router = useRouter();
  const app = useApp();
  const { date = todayISO(), slot = 'lunch' } = useLocalSearchParams<{ date?: string; slot?: string }>();
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<Food | null>(null);
  const [qty, setQty] = useState(1);
  const [creating, setCreating] = useState(false);

  const results = useMemo(() => app.searchFoods(query), [query, app]);

  if (selected) {
    return (
      <Screen scroll contentStyle={{ gap: spacing.lg }}>
        <Text variant="title">{selected.name}</Text>
        <Text variant="body" color={colors.textMuted}>Porção: {selected.serving}</Text>
        <Card>
          <Row style={{ justifyContent: 'space-around' }}>
            <Macro label="kcal" value={Math.round(selected.kcal * qty)} />
            <Macro label="Prot" value={Math.round(selected.protein * qty)} />
            <Macro label="Carb" value={Math.round(selected.carb * qty)} />
            <Macro label="Gord" value={Math.round(selected.fat * qty)} />
          </Row>
        </Card>
        <Row style={{ justifyContent: 'space-between', alignItems: 'center' }}>
          <Text variant="body">Quantidade (porções)</Text>
          <Stepper value={qty} min={1} max={20} onChange={setQty} />
        </Row>
        <Button title="Adicionar" onPress={() => { app.addMealEntry(date, slot, selected, qty); router.back(); }} />
        <Button title="Voltar" variant="ghost" size="md" onPress={() => setSelected(null)} />
      </Screen>
    );
  }

  if (creating) return <CustomFoodForm onCancel={() => setCreating(false)} onCreate={(f) => { setSelected(f); setCreating(false); }} />;

  return (
    <Screen>
      <TextField label="Buscar alimento" value={query} onChangeText={setQuery} placeholder="Ex.: frango, arroz…" />
      <View style={{ height: spacing.md }} />
      <FlatList
        data={results}
        keyExtractor={(f) => f.id}
        contentContainerStyle={{ gap: spacing.sm, paddingBottom: spacing.xxl }}
        ListHeaderComponent={<Button title="+ Criar alimento personalizado" variant="ghost" size="md" onPress={() => setCreating(true)} />}
        renderItem={({ item }) => (
          <Pressable onPress={() => setSelected(item)}>
            <Card>
              <Row style={{ justifyContent: 'space-between' }}>
                <View>
                  <Text variant="heading">{item.name}</Text>
                  <Text variant="caption">{item.serving} · {item.kcal} kcal · P{item.protein} C{item.carb} G{item.fat}</Text>
                </View>
                <Text variant="title" color={colors.accent}>+</Text>
              </Row>
            </Card>
          </Pressable>
        )}
      />
    </Screen>
  );
}

function Macro({ label, value }: { label: string; value: number }) {
  const { colors } = useTheme();
  return (
    <View style={{ alignItems: 'center' }}>
      <Text variant="heading">{value}</Text>
      <Text variant="caption">{label}</Text>
    </View>
  );
}

function CustomFoodForm({ onCreate, onCancel }: { onCreate: (f: Food) => void; onCancel: () => void }) {
  const { spacing } = useTheme();
  const app = useApp();
  const [name, setName] = useState('');
  const [kcal, setKcal] = useState('');
  const [protein, setProtein] = useState('');
  const [carb, setCarb] = useState('');
  const [fat, setFat] = useState('');

  const create = () => {
    if (!name) return;
    const f = app.addCustomFood({ name, kcal: Number(kcal) || 0, protein: Number(protein) || 0, carb: Number(carb) || 0, fat: Number(fat) || 0, serving: '1 porção' });
    onCreate(f);
  };

  return (
    <Screen scroll contentStyle={{ gap: spacing.md }}>
      <Text variant="title">Novo alimento</Text>
      <TextField label="Nome" value={name} onChangeText={setName} />
      <TextField label="Calorias (kcal)" value={kcal} onChangeText={setKcal} keyboardType="numeric" />
      <TextField label="Proteína (g)" value={protein} onChangeText={setProtein} keyboardType="numeric" />
      <TextField label="Carboidrato (g)" value={carb} onChangeText={setCarb} keyboardType="numeric" />
      <TextField label="Gordura (g)" value={fat} onChangeText={setFat} keyboardType="numeric" />
      <Button title="Criar" onPress={create} />
      <Button title="Cancelar" variant="ghost" size="md" onPress={onCancel} />
    </Screen>
  );
}
