import { useParams } from 'react-router-dom';

import { ImportHistory } from '@/features/imports/ui/ImportHistory';
import { ImportWorkflow } from '@/features/imports/ui/ImportWorkflow';

function ProjectImportsPage() {
  const { projectId = '' } = useParams();
  return (
    <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_22rem]">
      <ImportWorkflow projectId={projectId} />
      <ImportHistory projectId={projectId} />
    </div>
  );
}

export default ProjectImportsPage;
