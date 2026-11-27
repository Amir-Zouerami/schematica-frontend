import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';

import { useGateways } from '@/entities/gateways/gateways';
import { Avatar } from '@/entities/people/Avatar';
import { queryKeys } from '@/shared/api/queryKeys';
import { readImage } from '@/shared/lib/readImage';
import { ErrorText } from '@/shared/ui/porcelain/ErrorText';
import { Modal } from '@/shared/ui/porcelain/Modal';
import { toast } from '@/shared/ui/porcelain/toast';

interface PictureModalProps {
  userId: string;
  name: string;
  /** Uploads for this account; the signed-in person's own unless an administrator says otherwise. */
  upload?: (data: string) => Promise<void>;
  onClose: () => void;
}

export function PictureModal({ userId, name, upload, onClose }: PictureModalProps) {
  const { auth } = useGateways();
  const client = useQueryClient();
  const [chosen, setChosen] = useState<{ data: string; type: string } | null>(null);
  const read = useMutation({
    mutationFn: async (file: File) => ({ data: await readImage(file), type: file.type }),
    onSuccess: setChosen,
  });
  const save = useMutation({
    mutationFn: (data: string) => (upload ?? auth.setPicture)(data),
    onSuccess: async () => {
      await client.invalidateQueries({ queryKey: queryKeys.people() });
      await client.invalidateQueries({ queryKey: queryKeys.picture(userId) });
      toast('The profile picture has been updated');
      onClose();
    },
  });
  const choose = (file: File | undefined) => {
    if (file !== undefined) read.mutate(file);
  };

  return (
    <Modal title="Update profile picture" onClose={onClose}>
      <div className="modal-body stack">
        <label
          className="flex cursor-pointer flex-col items-center gap-3 rounded-2xl border border-dashed p-6 text-center"
          onDragOver={(event) => event.preventDefault()}
          onDrop={(event) => {
            event.preventDefault();
            choose(event.dataTransfer.files[0]);
          }}
        >
          {chosen === null ? (
            <Avatar userId={userId} name={name} />
          ) : (
            <img
              className="size-24 rounded-full object-cover"
              src={`data:${chosen.type};base64,${chosen.data}`}
              alt="Preview"
            />
          )}
          <b>Drag and drop a new image or click to browse.</b>
          <span className="hint-text">JPG, PNG or GIF, at most 5 MB</span>
          <input
            type="file"
            className="sr-only"
            accept="image/jpeg,image/png,image/gif"
            aria-label="Choose an image"
            onChange={(event) => choose(event.target.files?.[0])}
          />
        </label>
        <ErrorText errors={[read.error, save.error]} />
      </div>
      <footer className="modal-foot justify-end">
        <button type="button" className="button" onClick={onClose}>
          Cancel
        </button>
        <button
          type="button"
          className="button button-main"
          disabled={chosen === null || save.isPending}
          onClick={() => chosen !== null && save.mutate(chosen.data)}
        >
          Save picture
        </button>
      </footer>
    </Modal>
  );
}
