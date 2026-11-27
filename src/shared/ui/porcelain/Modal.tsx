import type { ReactNode } from 'react';

import * as Dialog from '@radix-ui/react-dialog';
import { X } from 'lucide-react';

interface ModalProps {
  title: string;
  /** Shown next to the title. */
  heading?: ReactNode;
  size?: 'small' | 'wide' | 'huge' | 'screen';
  onClose: () => void;
  children: ReactNode;
}

/** A dialog that is open for as long as it is rendered. */
export function Modal({ title, heading, size = 'small', onClose, children }: ModalProps) {
  return (
    <Dialog.Root open onOpenChange={(open) => (open ? undefined : onClose())}>
      <Dialog.Portal>
        <Dialog.Overlay className="modal-veil" />
        <Dialog.Content
          className={`modal ${size === 'small' ? '' : size === 'screen' ? 'modal-huge modal-screen' : `modal-${size}`}`}
          aria-describedby={undefined}
          // Closing goes through `onClose`, which may ask first.
          onInteractOutside={(event) => event.preventDefault()}
        >
          <header className="modal-head">
            <Dialog.Title>{title}</Dialog.Title>
            {heading}
            <button
              type="button"
              className="icon-button modal-close"
              aria-label="Close"
              onClick={onClose}
            >
              <X />
            </button>
          </header>
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

interface ConfirmProps {
  title: string;
  children: ReactNode;
  confirmLabel: string;
  pending?: boolean;
  error?: string | null;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmModal(props: ConfirmProps) {
  return (
    <Modal title={props.title} onClose={props.onCancel}>
      <div className="modal-body">
        {props.children}
        {props.error ? <p className="error-text mt-3">{props.error}</p> : null}
      </div>
      <footer className="modal-foot justify-end">
        <button type="button" className="button" onClick={props.onCancel}>
          Cancel
        </button>
        <button
          type="button"
          className="button button-danger"
          disabled={props.pending}
          onClick={props.onConfirm}
        >
          {props.confirmLabel}
        </button>
      </footer>
    </Modal>
  );
}
