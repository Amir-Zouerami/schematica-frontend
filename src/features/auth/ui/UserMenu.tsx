import { useQueryClient } from '@tanstack/react-query';
import { KeyRound, LogOut, Shield } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

import { useSessionStore } from '@/entities/session/sessionStore';
import { ChangePasswordDialog } from '@/features/auth/ui/ChangePasswordDialog';
import { apiRequest } from '@/shared/api/apiClient';
import { Avatar, AvatarFallback } from '@/shared/ui/avatar';
import { Button } from '@/shared/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/shared/ui/dropdown-menu';

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter((part) => part.length > 0)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('');
}

export function UserMenu() {
  const user = useSessionStore((state) => state.user);
  const signOut = useSessionStore((state) => state.signOut);
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [changingPassword, setChangingPassword] = useState(false);

  if (user === null) return null;

  function leaveSession() {
    signOut();
    queryClient.clear();
    void navigate('/login', { replace: true });
  }

  async function handleSignOut() {
    try {
      await apiRequest('/auth/logout', { method: 'POST' });
    } catch {
      // The session is dropped locally either way; a failed revoke must not trap the user signed in.
    }
    leaveSession();
  }

  return (
    <>
      <ChangePasswordDialog
        open={changingPassword}
        onOpenChange={setChangingPassword}
        onChanged={leaveSession}
      />
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" className="gap-2 px-2" aria-label="Account menu">
            <Avatar className="size-7">
              <AvatarFallback className="text-xs">{initials(user.displayName)}</AvatarFallback>
            </Avatar>
            <bdi className="hidden max-w-32 truncate text-sm sm:inline">{user.displayName}</bdi>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-56">
          <DropdownMenuLabel className="space-y-0.5">
            <div className="truncate" dir="auto">
              {user.displayName}
            </div>
            <div className="truncate text-xs font-normal text-muted-foreground">{user.email}</div>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          {user.systemRole === 'admin' ? (
            <DropdownMenuItem asChild className="lg:hidden">
              <Link to="/admin">
                <Shield className="size-4" />
                Admin
              </Link>
            </DropdownMenuItem>
          ) : null}
          <DropdownMenuItem onSelect={() => setChangingPassword(true)}>
            <KeyRound className="size-4" />
            Change password
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => void handleSignOut()}>
            <LogOut className="size-4" />
            Sign out
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </>
  );
}
