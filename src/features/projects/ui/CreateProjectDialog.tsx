import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import { type ReactNode, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { projectRoute } from '@/app/router/routeConfig';
import { createProject, projectKeys } from '@/features/projects/api/projectApi';
import { ProjectForm } from '@/features/projects/ui/ProjectForm';
import { describeError } from '@/shared/api/errors';
import { Button } from '@/shared/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/shared/ui/dialog';

export function CreateProjectDialog({ trigger }: { trigger?: ReactNode }) {
  const [open, setOpen] = useState(false);
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const create = useMutation({
    mutationFn: createProject,
    onSuccess: async (project) => {
      await queryClient.invalidateQueries({ queryKey: projectKeys.all });
      setOpen(false);
      void navigate(projectRoute(project.id, 'imports'));
    },
  });

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) create.reset();
      }}
    >
      <DialogTrigger asChild>
        {trigger ?? (
          <Button>
            <Plus className="size-4" />
            New project
          </Button>
        )}
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>New project</DialogTitle>
          <DialogDescription>
            A project holds one OpenAPI document and everything around it.
          </DialogDescription>
        </DialogHeader>
        <ProjectForm
          submitLabel="Create project"
          pending={create.isPending}
          error={create.isError ? describeError(create.error) : null}
          onSubmit={(input) => create.mutate(input)}
        />
      </DialogContent>
    </Dialog>
  );
}
