import { useParams } from 'react-router-dom';

import { ExportWorkflow } from '@/features/exports/ui/ExportWorkflow';

function ProjectExportsPage() {
  const { projectId = '' } = useParams();
  return <ExportWorkflow projectId={projectId} />;
}

export default ProjectExportsPage;
