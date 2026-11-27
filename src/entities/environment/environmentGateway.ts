export interface Variable {
  key: string;
  /** Null for secrets, which are only sent when asked for one at a time. */
  value: string | null;
  enabled: boolean;
  secret: boolean;
  description: string | null;
}

export interface Environment {
  id: string;
  name: string;
  description: string | null;
  variables: Variable[];
  etag: string;
}

export interface VariableInput {
  key: string;
  /** Omitted to keep the stored value. */
  value?: string;
  enabled: boolean;
  secret: boolean;
  description: string | null;
}

export interface EnvironmentInput {
  name: string;
  description: string | null;
  variables: VariableInput[];
}

export interface EnvironmentGateway {
  list(projectId: string, signal?: AbortSignal): Promise<Environment[]>;
  create(projectId: string, input: EnvironmentInput): Promise<Environment>;
  update(projectId: string, environment: Environment, input: EnvironmentInput): Promise<void>;
  remove(projectId: string, environmentId: string): Promise<void>;
  reveal(projectId: string, environmentId: string, key: string): Promise<string>;
}
