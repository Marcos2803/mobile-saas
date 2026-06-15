import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import type { ComponentProps } from 'react';

import { useTheme } from '../../theme/ThemeModeContext';
import { AppText } from './AppText';

type IconName = ComponentProps<typeof MaterialCommunityIcons>['name'];

type AppButtonProps = {
  label: string;
  onPress?: () => void;
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  icon?: IconName;
  fullWidth?: boolean;
  disabled?: boolean;
  loading?: boolean;
};

export function AppButton({
  label,
  onPress,
  variant = 'primary',
  icon,
  fullWidth = true,
  disabled = false,
  loading = false,
}: AppButtonProps) {
  const theme = useTheme();
  const isDisabled = disabled || loading;
  const backgroundColor =
    variant === 'secondary'
      ? theme.colors.surface
      : variant === 'ghost'
        ? 'transparent'
        : variant === 'danger'
          ? theme.colors.danger
          : theme.colors.primary;
  const borderColor =
    variant === 'ghost'
      ? 'transparent'
      : variant === 'primary' || variant === 'danger'
        ? backgroundColor
        : theme.colors.border;
  const textColor =
    variant === 'primary' || variant === 'danger' ? theme.colors.white : theme.colors.textPrimary;

  return (
    <Pressable
      accessibilityRole="button"
      disabled={isDisabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        {
          backgroundColor,
          borderColor,
          opacity: isDisabled ? 0.55 : pressed ? 0.9 : 1,
          width: fullWidth ? '100%' : undefined,
          minHeight: theme.layout.buttonMinHeight,
          borderRadius: theme.radius[16],
        },
      ]}
    >
      {loading ? (
        <ActivityIndicator color={textColor} />
      ) : (
        <View style={styles.content}>
          {icon ? <MaterialCommunityIcons name={icon} size={18} color={textColor} /> : null}
          <AppText variant="body" weight="bold" style={{ color: textColor }}>
            {label}
          </AppText>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
});
