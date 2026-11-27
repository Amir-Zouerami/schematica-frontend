import { describeError, isStaleWrite } from '@/shared/api/errors';
import { Alert } from '@/shared/ui/alert';
import { Button } from '@/shared/ui/button';

interface WriteErrorProps {
  error: unknown;
  /** Given by forms that hold a draft, so the user decides when to give it up. */
  onLoadLatest?: () => void;
}

/** Explains a failed write, calling out the case where someone else saved a newer revision first. */
export function WriteError({ error, onLoadLatest }: WriteErrorProps) {
  if (error === null || error === undefined) return null;
  if (!isStaleWrite(error)) return <Alert tone="danger">{describeError(error)}</Alert>;

  return (
    <Alert tone="warning" className="space-y-2">
      <p>
        {onLoadLatest === undefined
          ? 'The document changed since you opened it, so nothing was done. The latest version is loaded now; check it and try again.'
          : 'Someone else saved a newer revision, so nothing was saved. Your changes are still in the form: load the latest version to see theirs, or save again to replace what you edited here.'}
      </p>
      {onLoadLatest === undefined ? null : (
        <Button type="button" variant="outline" size="sm" onClick={onLoadLatest}>
          Load latest version
        </Button>
      )}
    </Alert>
  );
}
