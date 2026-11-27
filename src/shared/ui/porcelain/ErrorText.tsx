import { describeError } from '@/shared/api/errors';

/** The first failure among those given, in words a person can act on. */
export function ErrorText({ errors }: { errors: readonly unknown[] }) {
  const failure = errors.find((error) => error !== null && error !== undefined);
  return failure === undefined ? null : (
    <p className="error-text" role="alert">
      {describeError(failure)}
    </p>
  );
}
