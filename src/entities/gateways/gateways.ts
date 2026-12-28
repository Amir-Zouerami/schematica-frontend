import { createContext, useContext } from 'react';

import type { AccessGateway } from '@/entities/access/accessGateway';
import type { AdminGateway } from '@/entities/administration/adminGateway';
import type { AuthGateway } from '@/entities/auth/authGateway';
import type { CollaborationGateway } from '@/entities/collaboration/collaborationGateway';
import type { DocumentGateway } from '@/entities/document/documentGateway';
import type { EnvironmentGateway } from '@/entities/environment/environmentGateway';
import type { NamespaceGateway } from '@/entities/namespace/namespaceGateway';
import type { PeopleGateway } from '@/entities/people/peopleGateway';
import type { ProjectGateway } from '@/entities/project/projectGateway';
import type { TransferGateway } from '@/entities/transfer/transferGateway';

/** Everything the application can ask of its server, as interfaces. */
export interface Gateways {
  access: AccessGateway;
  admin: AdminGateway;
  auth: AuthGateway;
  collaboration: CollaborationGateway;
  documents: DocumentGateway;
  environments: EnvironmentGateway;
  namespaces: NamespaceGateway;
  people: PeopleGateway;
  projects: ProjectGateway;
  transfer: TransferGateway;
}

export const GatewaysContext = createContext<Gateways | null>(null);

export function useGateways(): Gateways {
  const gateways = useContext(GatewaysContext);
  if (gateways === null) throw new Error('No gateways were provided to this part of the app.');
  return gateways;
}
