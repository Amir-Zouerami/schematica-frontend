import type { VersionedAccessList } from '@/entities/access/accessGateway';
import type { Person, Team } from '@/entities/people/peopleGateway';

/**
 * The active people who can see a project: those it names, those in its teams, and those its
 * namespace gives a role, without the ones it denies.
 */
export function peopleWithAccess(
  list: VersionedAccessList,
  teams: readonly Team[],
  directory: readonly Person[],
): Person[] {
  const teamIds = new Set([...list.teams, ...list.inherited.teams].map((grant) => grant.teamId));
  const ids = new Set([
    ...list.members.map((member) => member.userId),
    ...list.inherited.members.map((member) => member.userId),
    ...teams.filter((team) => teamIds.has(team.id)).flatMap((team) => team.memberIds),
  ]);
  const denied = new Set(list.deniedUserIds);
  return directory.filter(
    (person) => person.active && ids.has(person.id) && !denied.has(person.id),
  );
}
