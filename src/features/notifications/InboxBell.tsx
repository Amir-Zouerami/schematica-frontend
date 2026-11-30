import { useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Bell, Volume2, VolumeX } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import type { Notification } from '@/entities/collaboration/collaborationGateway';

import { useGateways } from '@/entities/gateways/gateways';
import { Avatar } from '@/entities/people/Avatar';
import { queryKeys } from '@/shared/api/queryKeys';
import { formatDate } from '@/shared/lib/formatDate';
import { plainText } from '@/shared/lib/plainText';
import { playChime, prepareChimeOnFirstTap } from '@/shared/lib/playChime';
import { readPreference, writePreference } from '@/shared/lib/preferences';
import { projectRoute } from '@/shared/lib/projectRoute';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/shared/ui/dropdown-menu';
import { ByPerson } from '@/shared/ui/porcelain/ByPerson';

const soundKey = 'schematica-notification-sound';
const queryKey = queryKeys.notifications();

/** Everything that concerns the signed-in person, across all their projects. */
export function InboxBell() {
  const { collaboration } = useGateways();
  const client = useQueryClient();
  const navigate = useNavigate();
  const [sound, setSound] = useState(() => readPreference(soundKey) !== 'off');
  const list = useInfiniteQuery({
    queryKey,
    queryFn: ({ pageParam, signal }) => collaboration.inbox(pageParam, signal),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.meta.page < last.meta.totalPages ? last.meta.page + 1 : null),
    refetchInterval: 30_000,
  });
  const refresh = () => client.invalidateQueries({ queryKey });
  const readOne = useMutation({
    mutationFn: (id: string) => collaboration.markRead(id),
    onSuccess: refresh,
  });
  const readAll = useMutation({
    mutationFn: () => collaboration.markAllRead(),
    onSuccess: refresh,
  });
  const items = list.data?.pages.flatMap((page) => page.items) ?? [];
  const unread = list.data?.pages[0]?.unreadCount;

  useEffect(() => prepareChimeOnFirstTap(), []);

  // Only a rise heard while the page is open makes a sound, not what was already waiting.
  const heard = useRef<number | null>(null);
  useEffect(() => {
    if (unread === undefined) return;
    if (sound && heard.current !== null && unread > heard.current) playChime();
    heard.current = unread;
  }, [unread, sound]);

  const toggleSound = () => {
    writePreference(soundKey, sound ? 'off' : 'on');
    setSound(!sound);
  };

  const open = (notification: Notification) => {
    if (notification.readAt === null) readOne.mutate(notification.id);
    const { target } = notification;
    const search =
      target === null
        ? ''
        : `?${new URLSearchParams({ request: `${target.method} ${target.path}` }).toString()}`;
    void navigate(`${projectRoute(notification.projectId)}${search}`);
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          className="icon-button relative"
          aria-label={`Notifications, ${unread ?? 0} unread`}
        >
          <Bell />
          {unread !== undefined && unread > 0 ? <em className="badge-count">{unread}</em> : null}
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        className="max-h-[70vh] w-[min(22.5rem,calc(100vw-1rem))] overflow-auto"
      >
        <div className="flex items-center gap-3 px-2 py-1.5">
          <b>Notifications</b>
          {unread !== undefined && unread > 0 ? (
            <button type="button" className="link-button push-end" onClick={() => readAll.mutate()}>
              Mark all as read
            </button>
          ) : null}
          <button
            type="button"
            className={unread ? 'icon-button' : 'icon-button push-end'}
            aria-label={sound ? 'Turn notification sound off' : 'Turn notification sound on'}
            aria-pressed={sound}
            onClick={toggleSound}
          >
            {sound ? <Volume2 /> : <VolumeX />}
          </button>
        </div>
        {items.length === 0 ? <p className="empty">All caught up!</p> : null}
        {items.map((notification) => (
          <DropdownMenuItem
            key={notification.id}
            className={`items-start gap-2 ${notification.readAt === null ? 'bg-[var(--link-soft)]' : ''}`}
            onSelect={() => open(notification)}
          >
            <Avatar userId={notification.actor.userId} name={notification.actor.displayName} />
            <span className="min-w-0">
              <span className="block font-semibold">
                <ByPerson sentence={notification.title} person={notification.actor.displayName} />
              </span>
              <span className="line-clamp-2 block">
                <ByPerson
                  sentence={plainText(notification.body)}
                  person={notification.actor.displayName}
                />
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
