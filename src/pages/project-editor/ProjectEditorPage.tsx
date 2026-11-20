import { Upload } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';

import { projectRoute } from '@/app/router/routeConfig';
import { DetailsPanel } from '@/features/editor/ui/DetailsPanel';
import { HistoryPanel } from '@/features/editor/ui/HistoryPanel';
import { OperationsPanel } from '@/features/editor/ui/OperationsPanel';
import { QualityPanel } from '@/features/editor/ui/QualityPanel';
import { useActiveDocument } from '@/features/editor/ui/useActiveDocument';
import { describeError, isApiError } from '@/shared/api/errors';
import { Alert } from '@/shared/ui/alert';
import { Button } from '@/shared/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/shared/ui/card';
import { Skeleton } from '@/shared/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/shared/ui/tabs';

function ProjectEditorPage() {
  const { projectId = '' } = useParams();
  const { document, refresh } = useActiveDocument(projectId);

  if (document.isPending) return <Skeleton className="h-96 rounded-2xl" />;

  if (document.isError) {
    if (isApiError(document.error) && document.error.status === 404) {
      return (
        <Card className="luma-subtle-panel">
          <CardHeader className="items-center text-center">
            <Upload className="size-8 text-muted-foreground" />
            <CardTitle>Nothing to edit yet</CardTitle>
            <CardDescription>Import a document first, then come back to refine it.</CardDescription>
            <Button asChild className="mt-2">
              <Link to={projectRoute(projectId, 'imports')}>Import a document</Link>
            </Button>
          </CardHeader>
        </Card>
      );
    }
    return <Alert tone="danger">{describeError(document.error)}</Alert>;
  }

  const active = document.data;
  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">
        Editing revision {active.revision}. Every save creates a new revision, and a save is refused
        if someone else saved first.
      </p>
      <Tabs defaultValue="operations">
        <TabsList>
          <TabsTrigger value="operations">Operations</TabsTrigger>
          <TabsTrigger value="details">Details</TabsTrigger>
          <TabsTrigger value="quality">Quality</TabsTrigger>
          <TabsTrigger value="history">History</TabsTrigger>
        </TabsList>
        <Card className="luma-subtle-panel mt-3">
          <CardContent className="p-6">
            <TabsContent value="operations">
              <OperationsPanel projectId={projectId} etag={active.etag} onSaved={refresh} />
            </TabsContent>
            <TabsContent value="details">
              <DetailsPanel projectId={projectId} etag={active.etag} onSaved={refresh} />
            </TabsContent>
            <TabsContent value="quality">
              <QualityPanel projectId={projectId} />
            </TabsContent>
            <TabsContent value="history">
              <HistoryPanel
                projectId={projectId}
                etag={active.etag}
                currentRevision={active.revision}
                onSaved={refresh}
              />
            </TabsContent>
          </CardContent>
        </Card>
      </Tabs>
    </div>
  );
}

export default ProjectEditorPage;
