export interface Person {
  id: string;
  displayName: string;
  /** Null when the server does not show addresses to the signed-in person. */
  email: string | null;
  active: boolean;
  hasPicture: boolean;
}

export interface Team {
  id: string;
  name: string;
  memberIds: string[];
  /** The version of the team, sent back when changing it. */
  etag: string;
}

export interface PeopleGateway {
  directory(signal?: AbortSignal): Promise<Person[]>;
  picture(userId: string, signal?: AbortSignal): Promise<Blob>;
  teams(signal?: AbortSignal): Promise<Team[]>;
}
