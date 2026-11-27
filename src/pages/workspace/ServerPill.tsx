import { Link2 } from 'lucide-react';

import type { Server } from '@/entities/api-document/model/types';
import type { ProjectLink } from '@/entities/project/projectGateway';

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/shared/ui/dropdown-menu';
import { copyText } from '@/shared/ui/porcelain/toast';

interface ServerPillProps {
  servers: readonly Server[];
  links: readonly ProjectLink[];
  server: string;
  onChoose: (url: string) => void;
}

/** The server requests are written against, and the project's related links. */
export function ServerPill({ servers, links, server, onChoose }: ServerPillProps) {
  if (servers.length === 0 && links.length === 0) return null;
  return (
    <div className="floating server">
      {servers.length === 0 ? null : (
        <>
          <span className="text-[var(--dim)]">Server</span>
          <select
            className="select-plain"
            aria-label="Active server"
            dir="ltr"
            value={server}
            onChange={(event) => onChoose(event.target.value)}
          >
            {servers.map((entry) => (
              <option key={entry.url} value={entry.url}>
                {entry.url}
              </option>
            ))}
          </select>
          <button type="button" className="link-button" onClick={() => void copyText(server)}>
            Copy
          </button>
        </>
      )}
      {links.length === 0 ? null : (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button type="button" className="link-button inline-flex items-center gap-1">
              <Link2 className="size-3.5" />
              Links
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent>
            {links.map((link) => (
              <DropdownMenuItem key={`${link.name}:${link.url}`} asChild>
                <a href={link.url} target="_blank" rel="noreferrer noopener">
                  <bdi>{link.name}</bdi>
                </a>
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      )}
    </div>
  );
}
