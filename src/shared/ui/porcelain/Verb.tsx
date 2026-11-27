export function Verb({ method }: { method: string }) {
  return <span className={`verb method-${method}`}>{method}</span>;
}
