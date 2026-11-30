import type { ComponentProps, ReactNode } from 'react';

import { ThemeProvider as NextThemesProvider } from 'next-themes';

type NextThemeProviderProps = ComponentProps<typeof NextThemesProvider>;

interface ThemeProviderProps extends Pick<NextThemeProviderProps, 'defaultTheme' | 'storageKey'> {
  children: ReactNode;
}

export function ThemeProvider({ children, defaultTheme, storageKey }: ThemeProviderProps) {
  return (
    <NextThemesProvider
      attribute="class"
      defaultTheme={defaultTheme}
      disableTransitionOnChange
      enableSystem={false}
      storageKey={storageKey}
    >
      {children}
    </NextThemesProvider>
  );
}
