import type { Page } from '@/entities/project/projectGateway';

export interface RequestTarget {
  method: string;
  path: string;
}

export interface Note {
  id: string;
  author: { userId: string; displayName: string };
  body: string;
  createdAt: string;
  updatedAt: string;
}

export interface Activity {
  id: string;
  action: string;
  actor: { displayName?: string | null | undefined };
  summary: string;
  metadata: Record<string, unknown>;
  occurredAt: string;
}

export interface Authorship {
  createdBy: { displayName: string | null; at: string } | null;
  updatedBy: { displayName: string | null; at: string } | null;
}

export interface Lock {
  id: string;
  method: string;
  path: string;
  ownerId: string;
  ownerName: string;
}

export interface Notification {
  id: string;
  projectId: string;
  actor: { userId: string; displayName: string };
  /** The request it is about, when it is about one. */
  target: RequestTarget | null;
  title: string;
  body: string;
  readAt: string | null;
  createdAt: string;
}

export interface CollaborationGateway {
  notes(projectId: string, target: RequestTarget, signal?: AbortSignal): Promise<Note[]>;
  addNote(projectId: string, target: RequestTarget, body: string): Promise<void>;
  editNote(projectId: string, noteId: string, body: string): Promise<void>;
  deleteNote(projectId: string, noteId: string): Promise<void>;
  activity(projectId: string, page: number, signal?: AbortSignal): Promise<Page<Activity>>;
  authorship(projectId: string, target: RequestTarget, signal?: AbortSignal): Promise<Authorship>;
  locks(projectId: string, signal?: AbortSignal): Promise<Lock[]>;
  acquireLock(projectId: string, target: RequestTarget, clientId: string): Promise<string>;
  renewLock(projectId: string, lockId: string, clientId: string): Promise<void>;
  releaseLock(projectId: string, lockId: string): Promise<void>;
  inbox(page: number, signal?: AbortSignal): Promise<Page<Notification> & { unreadCount: number }>;
  markRead(notificationId: string): Promise<void>;
  markAllRead(): Promise<void>;
}
