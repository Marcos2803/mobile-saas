import { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View, type TextInputProps } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';

import { useTheme } from '../../theme/ThemeModeContext';
import { AppText } from './AppText';

type AppInputProps = TextInputProps & {
  label: string;
  errorMessage?: string | null;
  secureToggle?: boolean;
};

export function AppInput({
  label,
  errorMessage,
  secureToggle = false,
  secureTextEntry,
  editable = true,
  style,
  ...props
}: AppInputProps) {
  const theme = useTheme();
  const [isVisible, setIsVisible] = useState(false);
  const isSecure = Boolean(secureToggle || secureTextEntry);

  return (
    <View style={styles.wrapper}>
      <AppText variant="caption" weight="semibold" tone="secondary">
        {label}
      </AppText>

      <View
        style={[
          styles.field,
          {
            backgroundColor: theme.colors.inputBackground,
            borderColor: errorMessage ? theme.colors.danger : theme.colors.border,
            borderRadius: theme.radius[16],
          },
        ]}
      >
        <TextInput
          {...props}
          editable={editable}
          placeholderTextColor={theme.colors.textSecondary}
          secureTextEntry={isSecure ? !isVisible : false}
          style={[
            styles.input,
            {
              color: theme.colors.inputText,
            },
            style,
          ]}
        />

        {isSecure ? (
          <Pressable onPress={() => setIsVisible((current) => !current)} style={styles.action}>
            <MaterialCommunityIcons
              name={isVisible ? 'eye-off-outline' : 'eye-outline'}
              size={20}
              color={theme.colors.textSecondary}
            />
          </Pressable>
        ) : null}
      </View>

      {errorMessage ? (
        <AppText variant="caption" tone="danger">
          {errorMessage}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    gap: 8,
  },
  field: {
    minHeight: 52,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 16,
  },
  input: {
    flex: 1,
    fontSize: 16,
    paddingVertical: 14,
    paddingRight: 12,
  },
  action: {
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
});
