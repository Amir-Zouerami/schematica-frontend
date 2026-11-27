import { Moon, Sun } from 'lucide-react';
import { useTheme } from 'next-themes';

import { UserMenu } from '@/features/auth/ui/UserMenu';

export function AccountBar() {
  const { resolvedTheme, setTheme } = useTheme();
  const dark = resolvedTheme === 'dark';
  return (
    <div className="floating account">
      <button
        type="button"
        className="icon-button"
        aria-label={dark ? 'Use light theme' : 'Use dark theme'}
        onClick={() => setTheme(dark ? 'light' : 'dark')}
      >
        {dark ? <Sun /> : <Moon />}
      </button>
      <UserMenu />
    </div>
  );
}
