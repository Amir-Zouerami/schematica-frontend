import { Link } from 'react-router-dom';

import { appEnv } from '@/shared/config/env';

export function Brand({ project }: { project?: string | undefined }) {
  return (
    <Link to="/" className="floating brand">
      <span className="brand-mark" />
      <span>{appEnv.appName}</span>
      {project === undefined ? null : (
        <span className="font-medium text-[var(--dim)]">
          / <bdi>{project}</bdi>
        </span>
      )}
    </Link>
  );
}
