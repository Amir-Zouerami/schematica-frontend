import type { ReactNode } from 'react';

import * as Dialog from '@radix-ui/react-dialog';
import { X } from 'lucide-react';

/** A side panel that leaves the page behind it visible. */
export function Drawer(props: { title: string; onClose: () => void; children: ReactNode }) {
  return (
    <Dialog.Root open modal={false} onOpenChange={(open) => (open ? undefined : props.onClose())}>
      <Dialog.Content
        className="drawer"
        aria-describedby={undefined}
        onInteractOutside={(event) => event.preventDefault()}
      >
        <header className="modal-head">
          <Dialog.Title>{props.title}</Dialog.Title>
          <button
            type="button"
            className="icon-button modal-close"
            aria-label="Close"
            onClick={props.onClose}
          >
            <X />
          </button>
        </header>
        <div className="modal-body">{props.children}</div>
      </Dialog.Content>
    </Dialog.Root>
  );
}
