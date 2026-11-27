import type { ReactNode } from 'react';

import { QueryClientProvider } from '@tanstack/react-query';

import { gateways } from '@/app/gateways';
import { queryClient } from '@/app/providers/queryClient';
import { ThemeProvider } from '@/app/providers/ThemeProvider';
import { GatewaysContext } from '@/entities/gateways/gateways';

export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <GatewaysContext.Provider value={gateways}>
      <QueryClientProvider client={queryClient}>
        <ThemeProvider defaultTheme="system" storageKey="schematica-theme">
          {children}
        </ThemeProvider>
      </QueryClientProvider>
    </GatewaysContext.Provider>
  );
}
