import { useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Bell } from 'lucide-react';
import { z } from 'zod';

import { apiRequest, requestValidated } from '@/shared/api/apiClient';
import { formatDate } from '@/shared/lib/formatDate';
import { initials } from '@/shared/lib/initials';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/shared/ui/dropdown-menu';

const notificationSchema = z.object({
  id: z.string(),
  actor: z.object({ displayName: z.string() }),
  subject: z.object({
    resource: z.object({ path: z.string().nullable(), method: z.string().nullable() }),
  }),
  title: z.string(),
  body: z.string(),
  readAt: z.string().nullable(),
  createdAt: z.string(),
});
type Notification = z.infer<typeof notificationSchema>;

const pageSchema = z.object({
  items: z.array(notificationSchema),
  meta: z.object({ page: z.number(), totalPages: z.number() }),
  unreadCount: z.number(),
});

/** What happened in this project that concerns the signed-in person. */
export function NotificationBell(props: {
  projectId: string;
  onOpen: (method: string, path: string) => void;
}) {
  const client = useQueryClient();
  const root = `/projects/${props.projectId}/notifications`;
  const queryKey = ['notifications', props.projectId];
  const list = useInfiniteQuery({
    queryKey,
    queryFn: async ({ pageParam, signal }) =>
      (
        await requestValidated(root, pageSchema, {
          query: { page: pageParam, pageSize: 10 },
          signal,
        })
      ).data,
    initialPageParam: 1,
    getNextPageParam: (last) => (last.meta.page < last.meta.totalPages ? last.meta.page + 1 : null),
    refetchInterval: 30_000,
  });
  const refresh = () => client.invalidateQueries({ queryKey });
  const readOne = useMutation({
    mutationFn: (id: string) =>
      apiRequest(`${root}/${id}/read-state`, { method: 'PATCH', body: { read: true } }),
    onSuccess: refresh,
  });
  const readAll = useMutation({
    mutationFn: () => apiRequest(`${root}/read-all`, { method: 'POST' }),
    onSuccess: refresh,
  });
  const items = list.data?.pages.flatMap((page) => page.items) ?? [];
  const unread = list.data?.pages[0]?.unreadCount ?? 0;

  const open = (notification: Notification) => {
    if (notification.readAt === null) readOne.mutate(notification.id);
    const { method, path } = notification.subject.resource;
    if (method !== null && path !== null) props.onOpen(method.toLowerCase(), path);
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          className="icon-button relative"
          aria-label={`Notifications, ${unread} unread`}
        >
          <Bell />
          {unread > 0 ? <em className="badge-count">{unread}</em> : null}
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="max-h-[70vh] w-90 overflow-auto">
        <div className="flex items-center justify-between px-2 py-1.5">
          <b>Notifications</b>
          {unread > 0 ? (
            <button type="button" className="link-button" onClick={() => readAll.mutate()}>
              Mark all as read
            </button>
          ) : null}
        </div>
        {items.length === 0 ? <p className="empty">All caught up!</p> : null}
        {items.map((notification) => (
          <DropdownMenuItem
            key={notification.id}
            className={`items-start gap-2 ${notification.readAt === null ? 'bg-[var(--link-soft)]' : ''}`}
            onSelect={() => open(notification)}
          >
            <span className="avatar">{initials(notification.actor.displayName)}</span>
            <span className="min-w-0">
              <span className="block font-semibold" dir="auto">
                {notification.title}
              </span>
              <span className="line-clamp-2 block" dir="auto">
                {notification.body}
              </span>
              <small className="text-[var(--dim)]">{formatDate(notification.createdAt)}</small>
            </span>
          </DropdownMenuItem>
        ))}
        {list.hasNextPage ? (
          <button
            type="button"
            className="link-button p-2"
            onClick={() => void list.fetchNextPage()}
          >
            Load more
          </button>
        ) : null}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
