import { useRouteError } from 'react-router-dom';

import { describeError } from '@/shared/api/errors';

/** Shown in place of a screen that failed to load or to draw. */
export function RouteError() {
  const error = useRouteError();

  return (
    <div className="empty pt-40" role="alert">
      <p>This screen stopped working.</p>
      <p className="hint-text" dir="auto">
        {describeError(error)}
      </p>
      {/* A full load also picks up a newer build, whose files have other names. */}
      <button type="button" className="link-button" onClick={() => window.location.reload()}>
        Reload the page
      </button>
    </div>
  );
}
