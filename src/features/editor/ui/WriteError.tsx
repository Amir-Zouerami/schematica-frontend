import { describeError, isStaleWrite } from '@/shared/api/errors';
import { Alert } from '@/shared/ui/alert';

/** Explains a failed write, calling out the case where someone else saved a newer revision first. */
export function WriteError({ error }: { error: unknown }) {
  if (error === null || error === undefined) return null;
  return (
    <Alert tone={isStaleWrite(error) ? 'warning' : 'danger'}>
      {isStaleWrite(error)
        ? 'The document changed while you were editing, so nothing was saved. Your screen has been refreshed; review the latest version and try again.'
        : describeError(error)}
    </Alert>
  );
}
