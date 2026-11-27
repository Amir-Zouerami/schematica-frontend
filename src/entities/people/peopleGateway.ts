export interface Person {
  id: string;
  displayName: string;
  email: string;
  active: boolean;
  hasPicture: boolean;
}

export interface Team {
  id: string;
  name: string;
  memberIds: string[];
}

export interface PeopleGateway {
  directory(signal?: AbortSignal): Promise<Person[]>;
  picture(userId: string, signal?: AbortSignal): Promise<Blob>;
  teams(signal?: AbortSignal): Promise<Team[]>;
}
