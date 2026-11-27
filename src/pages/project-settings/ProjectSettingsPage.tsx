import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate, useParams } from 'react-router-dom';

import { MembersPanel } from '@/features/members/ui/MembersPanel';
import {
  deleteProject,
  getProject,
  projectKeys,
  updateProject,
} from '@/features/projects/api/projectApi';
import { ProjectForm } from '@/features/projects/ui/ProjectForm';
import { describeError } from '@/shared/api/errors';
import { Alert } from '@/shared/ui/alert';
import { Button } from '@/shared/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/shared/ui/card';
import { Skeleton } from '@/shared/ui/skeleton';

function ProjectSettingsPage() {
  const { projectId = '' } = useParams();
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const project = useQuery({
    queryKey: projectKeys.detail(projectId),
    queryFn: ({ signal }) => getProject(projectId, signal),
  });

  const save = useMutation({
    mutationFn: (input: Parameters<typeof updateProject>[1]) => updateProject(projectId, input),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: projectKeys.all });
    },
  });

  const remove = useMutation({
    mutationFn: () => deleteProject(projectId),
    onSuccess: async () => {
      // Leave first, so nothing on screen refetches the project that no longer exists.
      await navigate('/', { replace: true });
      queryClient.removeQueries({ queryKey: projectKeys.detail(projectId) });
      await queryClient.invalidateQueries({ queryKey: projectKeys.all });
    },
  });

  if (project.isError) return <Alert tone="danger">{describeError(project.error)}</Alert>;
  if (project.data === undefined) return <Skeleton className="h-80 rounded-2xl" />;

  return (
    <div className="grid gap-5 xl:grid-cols-2">
      <div className="space-y-5">
        <Card className="luma-subtle-panel">
          <CardHeader>
            <CardTitle>General</CardTitle>
            <CardDescription>
              Name, description, and how strictly imported files are checked.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <ProjectForm
              project={project.data}
              submitLabel="Save changes"
              pending={save.isPending}
              error={save.isError ? describeError(save.error) : null}
              onSubmit={(input) => save.mutate(input)}
            />
            {save.isSuccess ? <Alert tone="success">Saved.</Alert> : null}
          </CardContent>
        </Card>

        <Card className="luma-subtle-panel border-destructive/40">
          <CardHeader>
            <CardTitle>Delete project</CardTitle>
            <CardDescription>
              Removes the document, its history, imports, exports, comments and members. This cannot
              be undone.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {remove.isError ? <Alert tone="danger">{describeError(remove.error)}</Alert> : null}
            <Button
              variant="destructive"
              disabled={remove.isPending}
              onClick={() => {
                if (window.confirm(`Delete "${project.data.name}" permanently?`)) remove.mutate();
              }}
            >
              Delete this project
            </Button>
          </CardContent>
        </Card>
      </div>

      <MembersPanel projectId={projectId} />
    </div>
  );
}

export default ProjectSettingsPage;
