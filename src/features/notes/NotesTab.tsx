import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Maximize2, Minimize2 } from 'lucide-react';
import { useState } from 'react';

import { useSessionStore } from '@/entities/session/sessionStore';
import { listMembers, memberKeys } from '@/features/members/api/memberApi';
import { NoteInput } from '@/features/notes/NoteInput';
import {
  addNote,
  deleteNote,
  editNote,
  notesQuery,
  type Note,
  type NoteTarget,
} from '@/features/notes/notesApi';
import { describeError } from '@/shared/api/errors';
import { formatDate } from '@/shared/lib/formatDate';
import { initials } from '@/shared/lib/initials';
import { Markdown } from '@/shared/ui/markdown';
import { ConfirmModal } from '@/shared/ui/porcelain/Modal';
import { toast } from '@/shared/ui/porcelain/toast';

const withMentions = (text: string) => text.replace(/(^|\s)@([\p{L}\p{N}_]+)/gu, '$1**@$2**');

interface NotesTabProps {
  projectId: string;
  target: NoteTarget;
  /** Editors may remove anyone's note. */
  canModerate: boolean;
}

export function NotesTab({ projectId, target, canModerate }: NotesTabProps) {
  const client = useQueryClient();
  const userId = useSessionStore((state) => state.user?.id);
  const query = notesQuery(projectId, target);
  const notes = useQuery(query);
  const members = useQuery({
    queryKey: memberKeys.members(projectId),
    queryFn: ({ signal }) => listMembers(projectId, signal),
  });
  const [text, setText] = useState('');
  const [editing, setEditing] = useState<{ id: string; text: string } | null>(null);
  const [deleting, setDeleting] = useState<Note | null>(null);
  const [maximized, setMaximized] = useState(false);
  const people = (members.data ?? []).flatMap((member) => member.displayName ?? []);

  const refresh = (message: string) => async () => {
    await client.invalidateQueries({ queryKey: query.queryKey });
    toast(message);
  };
  const add = useMutation({
    mutationFn: () => addNote(projectId, target, text),
    onSuccess: async () => {
      setText('');
      await refresh('Note added')();
    },
  });
  const edit = useMutation({
    mutationFn: ({ id, text: body }: { id: string; text: string }) => editNote(projectId, id, body),
    onSuccess: async () => {
      setEditing(null);
      await refresh('Note updated')();
    },
  });
  const remove = useMutation({
    mutationFn: (id: string) => deleteNote(projectId, id),
    onSuccess: async () => {
      setDeleting(null);
      await refresh('Note deleted')();
    },
  });
  const failure = add.error ?? edit.error ?? notes.error;

  return (
    <div className={maximized ? 'notes notes-maximized' : 'notes'}>
      <div className="toolbar">
        <h2>Notes</h2>
        <button
          type="button"
          className="icon-button push-end"
          aria-label={maximized ? 'Restore notes' : 'Maximize notes'}
          onClick={() => setMaximized(!maximized)}
        >
          {maximized ? <Minimize2 /> : <Maximize2 />}
        </button>
      </div>
      {failure ? <p className="error-text">{describeError(failure)}</p> : null}
      {notes.data?.length === 0 ? <p className="empty">No notes yet.</p> : null}
      {notes.data?.map((note) => (
        <article key={note.id} className="note">
          {editing?.id === note.id ? (
            <>
              <NoteInput
                value={editing.text}
                people={people}
                onChange={(value) => setEditing({ id: note.id, text: value })}
              />
              <div className="row-wrap mt-2">
                <button
                  type="button"
                  className="button button-small"
                  onClick={() => setEditing(null)}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="button button-small button-main"
                  disabled={editing.text.trim() === '' || edit.isPending}
                  onClick={() => edit.mutate(editing)}
                >
                  Save note
                </button>
              </div>
            </>
          ) : (
            <Markdown text={withMentions(note.body)} />
          )}
          <footer>
            <span className="avatar">{initials(note.author.displayName)}</span>
            <b>
              <bdi>{note.author.displayName}</bdi>
            </b>
            <span className="hint-text">
              {formatDate(note.createdAt)}
              {note.updatedAt === note.createdAt ? '' : ' · edited'}
            </span>
            <span className="push-end flex gap-3">
              {note.author.userId === userId ? (
                <button
                  type="button"
                  className="link-button"
                  onClick={() => setEditing({ id: note.id, text: note.body })}
                >
                  Edit
                </button>
              ) : null}
              {note.author.userId === userId || canModerate ? (
                <button
                  type="button"
                  className="link-button !text-[var(--danger)]"
                  onClick={() => {
                    remove.reset();
                    setDeleting(note);
                  }}
                >
                  Delete
                </button>
              ) : null}
            </span>
          </footer>
        </article>
      ))}
      <NoteInput value={text} people={people} onChange={setText} />
      <button
        type="button"
        className="button button-main self-start"
        disabled={text.trim() === '' || add.isPending}
        onClick={() => add.mutate()}
      >
        Add note
      </button>
      {deleting === null ? null : (
        <ConfirmModal
          title="Delete note?"
          confirmLabel="Delete"
          pending={remove.isPending}
          error={remove.isError ? describeError(remove.error) : null}
          onConfirm={() => remove.mutate(deleting.id)}
          onCancel={() => setDeleting(null)}
        >
          This cannot be undone.
        </ConfirmModal>
      )}
    </div>
  );
}
