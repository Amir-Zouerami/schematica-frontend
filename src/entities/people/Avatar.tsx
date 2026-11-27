import { useQuery } from '@tanstack/react-query';
import { useEffect, useMemo } from 'react';

import { useGateways } from '@/entities/gateways/gateways';
import { directoryQuery } from '@/entities/people/queries';
import { initials } from '@/shared/lib/initials';

/** A person's picture, or their initials while there is none. */
export function Avatar({ userId, name }: { userId?: string | undefined; name: string }) {
  const { people } = useGateways();
  const directory = useQuery(directoryQuery(people));
  const hasPicture = directory.data?.find((person) => person.id === userId)?.hasPicture === true;
  // Pictures need the bearer token, so they cannot be a plain image address.
  const picture = useQuery({
    queryKey: ['picture', userId],
    queryFn: ({ signal }) => people.picture(userId ?? '', signal),
    enabled: hasPicture && userId !== undefined,
    staleTime: 5 * 60_000,
  });
  const url = useMemo(
    () => (picture.data === undefined ? null : URL.createObjectURL(picture.data)),
    [picture.data],
  );
  useEffect(
    () => () => {
      if (url !== null) URL.revokeObjectURL(url);
    },
    [url],
  );

  return url === null ? (
    <span className="avatar" title={name}>
      {initials(name)}
    </span>
  ) : (
    <img className="avatar object-cover" src={url} alt={name} title={name} />
  );
}
