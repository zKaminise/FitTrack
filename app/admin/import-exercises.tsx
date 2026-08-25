import { useState } from 'react';
import { View } from 'react-native';
import { Screen, Text, Card, Button, Row, Badge, EmptyState } from '@/components/ui';
import { TextField, OptionGroup } from '@/components/forms';
import { useTheme } from '@/theme/ThemeProvider';
import { useIsAdmin } from '@/services/rbac';
import { useStore } from '@/data/store';
import { allExercises } from '@/data/exerciseRegistry';
import { parseExerciseImport, type ImportResult } from '@/domain/exerciseImport';

const SAMPLE = `[
  { "name": "Crucifixo inclinado", "primaryMuscle": "chest", "equipment": "dumbbell", "instructions": ["Banco inclinado", "Abra e feche os braços"] }
]`;

/** Admin bulk import of exercises (§38). Validates before persisting. */
export default function ImportExercisesScreen() {
  const { colors, spacing } = useTheme();
  const isAdmin = useIsAdmin();
  const store = useStore();
  const [format, setFormat] = useState<'json' | 'csv'>('json');
  const [text, setText] = useState(SAMPLE);
  const [result, setResult] = useState<ImportResult | null>(null);

  if (!isAdmin) return <Screen><EmptyState icon="🔒" title="Acesso restrito" /></Screen>;

  const validate = () => setResult(parseExerciseImport(text, format, allExercises().map((e) => e.name)));

  const confirm = () => {
    if (!result) return;
    for (const ex of result.valid) store.addCustomExercise(ex);
    setResult(null);
    setText('');
  };

  return (
    <Screen scroll contentStyle={{ gap: spacing.md }}>
      <Text variant="title">Importar exercícios</Text>
      <Text variant="caption">
        Cole JSON ou CSV. Colunas: name, primaryMuscle, equipment, instructions, aliases, secondaryMuscles, difficulty, recordType, mediaType, mediaUrl.
      </Text>
      <OptionGroup options={[{ value: 'json', label: 'JSON' }, { value: 'csv', label: 'CSV' }]} value={format} onChange={(v) => setFormat(v as 'json' | 'csv')} />
      <TextField value={text} onChangeText={setText} multiline style={{ minHeight: 160 }} />
      <Button title="Validar" onPress={validate} />

      {result ? (
        <Card style={{ gap: spacing.sm }}>
          <Row gap={spacing.sm}>
            <Badge label={`${result.valid.length} válidos`} color={colors.success} />
            <Badge label={`${result.invalid.length} inválidos`} color={colors.danger} />
            <Badge label={`${result.duplicates.length} duplicados`} color={colors.warning} />
          </Row>
          {result.invalid.slice(0, 8).map((e, i) => (
            <Text key={i} variant="caption" color={colors.danger}>Linha {e.row}: {e.reason}</Text>
          ))}
          {result.duplicates.length ? <Text variant="caption" color={colors.warning}>Duplicados: {result.duplicates.join(', ')}</Text> : null}
          {result.valid.length ? (
            <Button title={`Importar ${result.valid.length} exercícios`} onPress={confirm} />
          ) : (
            <Text variant="caption">Nada válido para importar.</Text>
          )}
          <Text variant="caption" color={colors.textMuted}>
            No modo real, itens globais são inseridos no backend via role admin; aqui entram como exercícios da sua conta.
          </Text>
        </Card>
      ) : null}
    </Screen>
  );
}
