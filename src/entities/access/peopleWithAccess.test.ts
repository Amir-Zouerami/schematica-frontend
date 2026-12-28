import { describe, expect, it } from 'vitest';

import type { VersionedAccessList } from '@/entities/access/accessGateway';
import type { Person, Team } from '@/entities/people/peopleGateway';

import { peopleWithAccess } from '@/entities/access/peopleWithAccess';

const person = (id: string, active = true): Person => ({
  id,
  displayName: id,
  email: null,
  active,
  hasPicture: false,
});
const team = (id: string, memberIds: string[]): Team => ({ id, name: id, memberIds, etag: '' });

const directory = ['own', 'viaTeam', 'fromNamespace', 'fromNamespaceTeam', 'denied', 'nobody'].map(
  (id) => person(id),
);
const teams = [team('t1', ['viaTeam']), team('t2', ['fromNamespaceTeam', 'denied'])];

const list: VersionedAccessList = {
  etag: '',
  members: [{ userId: 'own', role: 'owner' }],
  teams: [{ teamId: 't1', role: 'editor' }],
  deniedUserIds: ['denied'],
  inherited: {
    namespaceId: 'n',
    namespaceName: 'N',
    members: [{ userId: 'fromNamespace', role: 'viewer' }],
    teams: [{ teamId: 't2', role: 'viewer' }],
  },
};

describe('the people who can see a project', () => {
  it('counts its members, its teams, and whoever its namespace gives a role', () => {
    expect(peopleWithAccess(list, teams, directory).map((p) => p.id)).toEqual([
      'own',
      'viaTeam',
      'fromNamespace',
      'fromNamespaceTeam',
    ]);
  });

  it('leaves out those it denies, even through a team', () => {
    expect(peopleWithAccess(list, teams, directory).map((p) => p.id)).not.toContain('denied');
  });

  it('leaves out accounts that are switched off', () => {
    const off = [person('own', false), person('viaTeam')];
    expect(peopleWithAccess(list, teams, off).map((p) => p.id)).toEqual(['viaTeam']);
  });
});
