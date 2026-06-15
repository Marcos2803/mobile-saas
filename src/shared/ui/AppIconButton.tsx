import { Pressable, StyleSheet } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import type { ComponentProps } from 'react';

import { useTheme } from '../../theme/ThemeModeContext';

type IconName = ComponentProps<typeof MaterialCommunityIcons>['name'];

type AppIconButtonProps = {
  icon: IconName;
  onPress?: () => void;
  tone?: 'default' | 'primary';
  disabled?: boolean;
};

export function AppIconButton({
  icon,
  onPress,
  tone = 'default',
  disabled = false,
}: AppIconButtonProps) {
  const theme = useTheme();

  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        {
          backgroundColor: tone === 'primary' ? theme.colors.primary : theme.colors.surface,
          borderColor: tone === 'primary' ? theme.colors.primary : theme.colors.border,
          opacity: disabled ? 0.45 : pressed ? 0.88 : 1,
        },
      ]}
    >
      <MaterialCommunityIcons
        name={icon}
        size={20}
        color={tone === 'primary' ? theme.colors.white : theme.colors.textPrimary}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    width: 44,
    height: 44,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
