import { leadingName } from '@/shared/lib/leadingName';

/**
 * An English sentence that may begin with a name or end in quoted text of another direction. Each
 * is isolated: a Persian name at the start would otherwise lay the whole sentence out backwards.
 */
export function ByPerson({ sentence, person }: { sentence: string; person: string }) {
  const { name, rest } = leadingName(sentence, person);
  if (name === null) return <span dir="auto">{sentence}</span>;
  const quoted = /^( wrote: )(.*)$/su.exec(rest);
  return (
    <span dir="ltr">
      <bdi>{name}</bdi>
      {quoted === null ? (
        rest
      ) : (
        <>
          {quoted[1]}
          <bdi>{quoted[2]}</bdi>
        </>
      )}
    </span>
  );
}
