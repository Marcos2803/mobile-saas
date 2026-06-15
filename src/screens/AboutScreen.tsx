import { useMemo } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { AppThemeColors } from '../theme/colors';
import { useAppTheme } from '../theme/ThemeModeContext';

const items = [
  {
    title: 'Politica de Privacidade',
    text: 'Tenha acesso a nossa politica de privacidade.',
  },
  {
    title: 'Termos de Uso',
    text: 'Tenha acesso aos nossos termos de uso.',
  },
  {
    title: 'Contato com a FourFit',
    text: 'Em caso de duvida, estamos aqui para ajudar.',
  },
  {
    title: 'Exclusao de dados',
    text: 'Solicite a exclusao dos seus dados.',
  },
];

export function AboutScreen() {
  const colors = useAppTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.heroCard}>
        <Text style={styles.brand}>FOURFIT</Text>
        <Text style={styles.heroText}>Informacoes institucionais, suporte e documentos importantes do aplicativo.</Text>
      </View>

      {items.map((item) => (
        <View key={item.title} style={styles.itemCard}>
          <Text style={styles.itemTitle}>{item.title}</Text>
          <Text style={styles.itemText}>{item.text}</Text>
        </View>
      ))}

      <View style={styles.versionBlock}>
        <Text style={styles.versionTitle}>Versao</Text>
        <Text style={styles.versionText}>1.0.0</Text>
      </View>
    </ScrollView>
  );
}

const createStyles = (colors: AppThemeColors) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: 20,
    gap: 16,
  },
  heroCard: {
    backgroundColor: colors.surface,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 22,
    gap: 8,
  },
  brand: {
    color: colors.heading,
    fontSize: 34,
    fontWeight: '300',
    letterSpacing: 3,
    textAlign: 'center',
  },
  heroText: {
    color: colors.textMuted,
    fontSize: 14,
    lineHeight: 21,
    textAlign: 'center',
  },
  itemCard: {
    backgroundColor: colors.surface,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 20,
    gap: 8,
  },
  itemTitle: {
    color: colors.heading,
    fontSize: 18,
    fontWeight: '800',
  },
  itemText: {
    color: colors.textMuted,
    fontSize: 15,
    lineHeight: 22,
  },
  versionBlock: {
    alignItems: 'center',
    marginTop: 8,
    gap: 4,
  },
  versionTitle: {
    color: colors.heading,
    fontSize: 18,
    fontWeight: '800',
  },
  versionText: {
    color: colors.textMuted,
    fontSize: 14,
  },
});
