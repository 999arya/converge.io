import { sounds } from '../utils/sound';
import { setTheme, useTheme } from '../utils/theme';

type ThemeToggleProps = {
  className?: string | undefined;
};

export const ThemeToggle = ({ className }: ThemeToggleProps) => {
  const theme = useTheme();
  const isDark = theme === 'dark';
  const label = isDark ? 'Switch to light mode' : 'Switch to dark mode';

  return (
    <button
      type="button"
      onClick={() => {
        const nextTheme = isDark ? 'light' : 'dark';
        setTheme(nextTheme);
        try {
          sounds.playClick();
        } catch {
          // Audio is optional; never let a blocked AudioContext stop the theme toggle.
        }
      }}
      className={`mc-btn mc-btn-slate w-8 h-8 text-xs p-0 flex items-center justify-center ${className ?? ''}`}
      title={label}
      aria-label={label}
    >
      <span>{isDark ? '☀️' : '🌙'}</span>
    </button>
  );
};
