import { useThemeMode } from '../../theme/ThemeModeContext';
import { AppIconButton } from './AppIconButton';

export function ThemeToggleButton() {
  const { isDark, toggleMode } = useThemeMode();

  return <AppIconButton icon={isDark ? 'weather-sunny' : 'weather-night'} onPress={toggleMode} />;
}
