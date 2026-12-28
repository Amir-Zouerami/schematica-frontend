import type { Gateways } from '@/entities/gateways/gateways';
import type { HttpClient } from '@/shared/api/httpClient';

import { createHttpAccessGateway } from '@/entities/access/httpAccessGateway';
import { createHttpAdminGateway } from '@/entities/administration/httpAdminGateway';
import { createHttpAuthGateway } from '@/entities/auth/httpAuthGateway';
import { createHttpCollaborationGateway } from '@/entities/collaboration/httpCollaborationGateway';
import { createHttpDocumentGateway } from '@/entities/document/httpDocumentGateway';
import { createHttpEnvironmentGateway } from '@/entities/environment/httpEnvironmentGateway';
import { createHttpNamespaceGateway } from '@/entities/namespace/httpNamespaceGateway';
import { createHttpPeopleGateway } from '@/entities/people/httpPeopleGateway';
import { createHttpProjectGateway } from '@/entities/project/httpProjectGateway';
import { createHttpTransferGateway } from '@/entities/transfer/httpTransferGateway';

/** The composition root: the only module that picks implementations. */
export function createGateways(http: HttpClient, baseUrl: string): Gateways {
  return {
    access: createHttpAccessGateway(http),
    admin: createHttpAdminGateway(http),
    auth: createHttpAuthGateway(http, baseUrl),
    collaboration: createHttpCollaborationGateway(http),
    documents: createHttpDocumentGateway(http),
    environments: createHttpEnvironmentGateway(http),
    namespaces: createHttpNamespaceGateway(http),
    people: createHttpPeopleGateway(http),
    projects: createHttpProjectGateway(http),
    transfer: createHttpTransferGateway(http),
  };
}
