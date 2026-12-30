import { useState } from 'react';

const pageSize = 10;

/** Searches and pages a list that is already loaded. */
export function usePaged<TItem>(items: readonly TItem[], textOf: (item: TItem) => string) {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const needle = search.trim().toLocaleLowerCase();
  const found = items.filter((item) => textOf(item).toLocaleLowerCase().includes(needle));
  const totalPages = Math.max(1, Math.ceil(found.length / pageSize));
  const current = Math.min(page, totalPages);

  return {
    search,
    setSearch(next: string) {
      setSearch(next);
      setPage(1);
    },
    page: current,
    setPage,
    totalPages,
    totalItems: found.length,
    items: found.slice((current - 1) * pageSize, current * pageSize),
  };
}
