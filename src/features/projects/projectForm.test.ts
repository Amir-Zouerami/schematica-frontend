import { describe, expect, it } from 'vitest';

import type { Project, ProjectInput } from '@/entities/project/projectGateway';

import { describeMoveFailure, hasUnsavedChanges } from '@/features/projects/projectForm';
import { ApiError } from '@/shared/api/errors';

const project: Project = {
  id: 'p1',
  namespaceId: 'n1',
  name: 'Billing',
  description: null,
  validation: { lintPolicy: 'warn' },
  links: [{ name: 'Wiki', url: 'https://wiki.example.com' }],
  etag: 'W/"project-1"',
  createdAt: '2026-06-01T00:00:00.000Z',
  updatedAt: '2026-06-01T00:00:00.000Z',
};
const saved: ProjectInput = {
  namespaceId: 'n1',
  name: 'Billing',
  description: '',
  validation: { lintPolicy: 'warn' },
  links: [{ name: 'Wiki', url: 'https://wiki.example.com' }],
};
const servers = [{ url: 'https://api.example.com', description: 'Live' }];

describe('unsaved changes in the project dialog', () => {
  it('sees none when nothing was touched, and ignores blank rows and padding', () => {
    expect(hasUnsavedChanges(project, saved, servers, servers)).toBe(false);
    expect(
      hasUnsavedChanges(
        project,
        { ...saved, links: [...saved.links, { name: '', url: '' }] },
        [...servers, { url: '  ', description: '' }],
        servers,
      ),
    ).toBe(false);
  });

  it('sees a changed name, description, validation, link or server', () => {
    expect(hasUnsavedChanges(project, { ...saved, name: 'Payments' }, servers, servers)).toBe(true);
    expect(hasUnsavedChanges(project, { ...saved, description: 'x' }, servers, servers)).toBe(true);
    expect(
      hasUnsavedChanges(
        project,
        { ...saved, validation: { lintPolicy: 'strict' } },
        servers,
        servers,
      ),
    ).toBe(true);
    expect(hasUnsavedChanges(project, { ...saved, links: [] }, servers, servers)).toBe(true);
    expect(hasUnsavedChanges(project, saved, [], servers)).toBe(true);
  });
});

describe('why a move failed', () => {
  it('says a taken name is for the person to change before moving', () => {
    const taken = new ApiError('A project named "Billing" already exists in this namespace.', {
      status: 409,
      requestId: null,
      code: 'RESOURCE_CONFLICT',
      details: null,
    });

    expect(describeMoveFailure(taken, 'Payments')).toBe(
      '“Payments” already has a project with this name. Rename this project first, then move it.',
    );
  });

  it('leaves any other failure as the server worded it', () => {
    const refused = new ApiError('You may not create projects in this namespace.', {
      status: 403,
      requestId: null,
      code: 'FORBIDDEN',
      details: null,
    });

    expect(describeMoveFailure(refused, 'Payments')).toBe(
      'You may not create projects in this namespace.',
    );
  });
});
