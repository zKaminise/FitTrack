import { useState } from 'react';
import { useLocalSearchParams } from 'expo-router';
import { Screen, Text, Button } from '@/components/ui';
import { TextField } from '@/components/forms';
import { useTheme } from '@/theme/ThemeProvider';

/** Legal & support content (§55). App-owned policy text (placeholder copy). */
const DOCS: Record<string, { title: string; body: string[] }> = {
  terms: {
    title: 'Termos de Uso',
    body: [
      'Ao usar o FitTrack você concorda em utilizá-lo de forma responsável.',
      'As sugestões de treino e alimentação são informativas e não substituem avaliação de médico, nutricionista ou profissional de Educação Física.',
      'Você é responsável por avaliar sua condição física antes de iniciar qualquer exercício.',
    ],
  },
  privacy: {
    title: 'Política de Privacidade',
    body: [
      'Seus dados de saúde (peso, alimentação, onboarding, histórico) são privados por padrão e não são exibidos publicamente.',
      'Você pode consultar, editar e excluir seus dados a qualquer momento, incluindo a exclusão completa da conta (LGPD).',
      'Não utilizamos seus dados privados de fitness para publicidade sem consentimento explícito.',
    ],
  },
  community: {
    title: 'Política de Comunidade',
    body: [
      'Respeite os demais membros. Assédio, discurso de ódio e spam não são tolerados.',
      'Denúncias são analisadas pela moderação. Conteúdo que viole as regras pode ser removido.',
      'Você pode bloquear usuários e reportar publicações a qualquer momento.',
    ],
  },
};

export default function LegalScreen() {
  const { spacing, colors } = useTheme();
  const { doc } = useLocalSearchParams<{ doc: string }>();

  if (doc === 'support') return <SupportForm />;

  const content = DOCS[doc] ?? { title: 'Documento', body: ['Conteúdo indisponível.'] };
  return (
    <Screen scroll>
      <Text variant="title" style={{ marginBottom: spacing.lg }}>{content.title}</Text>
      {content.body.map((p, i) => (
        <Text key={i} variant="body" color={colors.textMuted} style={{ marginBottom: spacing.md }}>{p}</Text>
      ))}
    </Screen>
  );
}

function SupportForm() {
  const { spacing } = useTheme();
  const [text, setText] = useState('');
  const [sent, setSent] = useState(false);
  return (
    <Screen scroll contentStyle={{ gap: spacing.md }}>
      <Text variant="title">Suporte & Feedback</Text>
      <TextField label="Descreva o problema ou sugestão" value={text} onChangeText={setText} multiline style={{ minHeight: 120 }} />
      {sent ? <Text variant="body">Obrigado! Recebemos sua mensagem.</Text> : <Button title="Enviar" onPress={() => { if (text.trim()) setSent(true); }} />}
    </Screen>
  );
}
