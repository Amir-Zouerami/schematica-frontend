export function Pager(props: { page: number; totalPages: number; onPage: (page: number) => void }) {
  if (props.totalPages <= 1) return null;
  return (
    <div className="row-wrap mt-3">
      <span className="hint-text">
        Page {props.page} of {props.totalPages}
      </span>
      <button
        type="button"
        className="button button-small push-end"
        disabled={props.page <= 1}
        onClick={() => props.onPage(props.page - 1)}
      >
        Previous
      </button>
      <button
        type="button"
        className="button button-small"
        disabled={props.page >= props.totalPages}
        onClick={() => props.onPage(props.page + 1)}
      >
        Next
      </button>
    </div>
  );
}
