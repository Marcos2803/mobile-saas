import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppButton } from '../../../../shared/ui/AppButton';
import { AppCard } from '../../../../shared/ui/AppCard';
import { AppScreen } from '../../../../shared/ui/AppScreen';
import { AppText } from '../../../../shared/ui/AppText';
import { useTheme } from '../../../../theme/ThemeModeContext';

const QUESTIONS = [
  'Algum medico ja informou que voce tem problema cardiaco e deve praticar atividade fisica apenas com supervisao?',
  'Voce sente dor no peito quando pratica atividade fisica?',
  'No ultimo mes, voce sentiu dor no peito mesmo sem estar fazendo atividade fisica?',
  'Voce perde equilibrio por tontura ou ja perdeu a consciencia?',
  'Voce tem problema osseo ou articular que pode piorar com exercicio?',
  'Voce usa medicamento para pressao arterial ou problema cardiaco?',
  'Existe algum outro motivo pelo qual voce nao deveria fazer atividade fisica neste momento?',
] as const;

export function ParQScreen() {
  const theme = useTheme();
  const [answers, setAnswers] = useState<Record<number, boolean | null>>({});

  const hasCompleted = QUESTIONS.every((_, index) => answers[index] !== undefined && answers[index] !== null);
  const hasAnyPositiveAnswer = useMemo(
    () => Object.values(answers).some((value) => value === true),
    [answers],
  );

  function setAnswer(index: number, value: boolean) {
    setAnswers((current) => ({
      ...current,
      [index]: value,
    }));
  }

  function resetAnswers() {
    setAnswers({});
  }

  return (
    <AppScreen
      header={{
        title: 'Questionario PAR-Q',
        subtitle: 'Prontidao para atividade fisica',
        leftAction: 'back',
      }}
    >
      <AppCard>
        <AppText variant="body" tone="secondary">
          Este questionario e uma triagem inicial. Se houver qualquer resposta positiva, o ideal e alinhar a pratica com a equipe da academia e um profissional de saude.
        </AppText>
      </AppCard>

      {QUESTIONS.map((question, index) => {
        const value = answers[index];

        return (
          <AppCard key={question}>
            <AppText variant="body" weight="semibold">
              {index + 1}. {question}
            </AppText>

            <View style={styles.optionRow}>
              <Pressable
                onPress={() => setAnswer(index, false)}
                style={[
                  styles.optionButton,
                  {
                    borderColor: value === false ? theme.colors.primary : theme.colors.border,
                    backgroundColor: value === false ? theme.colors.primarySoft : theme.colors.surface,
                  },
                ]}
              >
                <AppText variant="caption" weight="bold" tone={value === false ? 'primary' : 'secondary'}>
                  Nao
                </AppText>
              </Pressable>

              <Pressable
                onPress={() => setAnswer(index, true)}
                style={[
                  styles.optionButton,
                  {
                    borderColor: value === true ? theme.colors.danger : theme.colors.border,
                    backgroundColor: value === true ? 'rgba(239, 68, 68, 0.10)' : theme.colors.surface,
                  },
                ]}
              >
                <AppText variant="caption" weight="bold" tone={value === true ? 'danger' : 'secondary'}>
                  Sim
                </AppText>
              </Pressable>
            </View>
          </AppCard>
        );
      })}

      <AppCard>
        <AppText variant="h3">Resultado</AppText>
        {!hasCompleted ? (
          <AppText variant="body" tone="secondary">
            Responda todas as perguntas para ver a orientacao final.
          </AppText>
        ) : hasAnyPositiveAnswer ? (
          <AppText variant="body" tone="danger">
            Pelo menos uma resposta exige atencao. Procure orientacao antes de iniciar ou intensificar os treinos.
          </AppText>
        ) : (
          <AppText variant="body" tone="success">
            Nao houve respostas positivas. Em principio, nao ha restricao aparente para iniciar atividade fisica leve a moderada.
          </AppText>
        )}

        <AppButton label="Limpar respostas" variant="secondary" onPress={resetAnswers} />
      </AppCard>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  optionRow: {
    flexDirection: 'row',
    gap: 12,
  },
  optionButton: {
    flex: 1,
    minHeight: 48,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
});
