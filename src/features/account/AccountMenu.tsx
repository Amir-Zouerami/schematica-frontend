import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ImageIcon, KeyRound, LogOut, Shield } from 'lucide-react';
import { lazy, Suspense, useState } from 'react';

import { useGateways } from '@/entities/gateways/gateways';
import { Avatar } from '@/entities/people/Avatar';
import { teamsQuery } from '@/entities/people/queries';
import { useSessionStore } from '@/entities/session/sessionStore';
import { PasswordModal } from '@/features/account/PasswordModal';
import { PictureModal } from '@/features/account/PictureModal';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/shared/ui/dropdown-menu';

const AdminModal = lazy(() => import('@/features/admin/AdminModal'));

export function AccountMenu() {
  const { auth, people } = useGateways();
  const user = useSessionStore((state) => state.user);
  const signOut = useSessionStore((state) => state.signOut);
  const client = useQueryClient();
  const teams = useQuery(teamsQuery(people));
  const [dialog, setDialog] = useState<'admin' | 'picture' | 'password' | null>(null);

  if (user === null) return null;
  const mine = (teams.data ?? []).filter((team) => team.memberIds.includes(user.id));

  const leave = () => {
    signOut();
    client.clear();
  };
  const logOut = async () => {
    // The session is dropped locally either way; a failed revoke must not trap anyone signed in.
    await auth.logout().catch(() => undefined);
    leave();
  };

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button type="button" className="cursor-pointer rounded-full" aria-label="Account menu">
            <Avatar userId={user.id} name={user.displayName} />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-60">
          <DropdownMenuLabel>
            <bdi className="block truncate">{user.displayName}</bdi>
            <span className="block truncate text-xs font-normal text-muted-foreground">
              {user.email} · {user.systemRole}
            </span>
            {mine.length > 0 ? (
              <span className="mt-1 block text-xs font-normal text-muted-foreground">
                Team: {mine.map((team) => team.name).join(', ')}
              </span>
            ) : null}
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          {user.systemRole === 'admin' ? (
            <DropdownMenuItem onSelect={() => setDialog('admin')}>
              <Shield className="size-4" />
              Admin panel
            </DropdownMenuItem>
          ) : null}
          <DropdownMenuItem onSelect={() => setDialog('picture')}>
            <ImageIcon className="size-4" />
            Update profile picture
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => setDialog('password')}>
            <KeyRound className="size-4" />
            Change password
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => void logOut()}>
            <LogOut className="size-4" />
            Log out
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      {dialog === 'admin' ? (
        <Suspense fallback={null}>
          <AdminModal onClose={() => setDialog(null)} />
        </Suspense>
      ) : null}
      {dialog === 'picture' ? (
        <PictureModal userId={user.id} name={user.displayName} onClose={() => setDialog(null)} />
      ) : null}
      {dialog === 'password' ? (
        <PasswordModal onChanged={leave} onClose={() => setDialog(null)} />
      ) : null}
    </>
  );
}
