import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowRightLeft, Info } from 'lucide-react';
import { type FormEvent, useMemo, useState } from 'react';

import type { NamespaceAccess } from '@/entities/namespace/namespaceGateway';
import type { Project } from '@/entities/project/projectGateway';

import { useGateways } from '@/entities/gateways/gateways';
import { describeMoveFailure } from '@/features/projects/projectForm';
import { queryKeys } from '@/shared/api/queryKeys';
import { ErrorText } from '@/shared/ui/porcelain/ErrorText';
import { Modal } from '@/shared/ui/porcelain/Modal';
import { toast } from '@/shared/ui/porcelain/toast';

interface BulkTransferModalProps {
  namespaces: readonly NamespaceAccess[];
  /** When opened from a namespace card, pre-filter the picker to that namespace. */
  initialSourceId: string | null;
  onClose: () => void;
}

interface TransferFailure {
  projectId: string;
  projectName: string;
  reason: string;
}

interface TransferReport {
  movedCount: number;
  targetName: string;
  failures: TransferFailure[];
}

/**
 * Lets administrators select any projects across all namespaces and transfer them
 * into a chosen target namespace in one batch.
 */
export function BulkTransferModal({
  namespaces,
  initialSourceId,
  onClose,
}: BulkTransferModalProps) {
  const { projects: projectGateway } = useGateways();
  const client = useQueryClient();
  const allProjects = useQuery({
    queryKey: [...queryKeys.projects.all(), 'bulk-transfer', 'all'],
    queryFn: ({ signal }) => projectGateway.listAll('all', signal),
    staleTime: 0,
  });

  const [sourceFilter, setSourceFilter] = useState<string>(initialSourceId ?? '');
  const [search, setSearch] = useState('');
  const [selectedIds, setSelectedIds] = useState<ReadonlySet<string>>(() => new Set());
  const [targetId, setTargetId] = useState<string>(() => {
    const firstDifferent = namespaces.find((ns) => ns.id !== initialSourceId);
    return firstDifferent?.id ?? namespaces[0]?.id ?? '';
  });
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [report, setReport] = useState<TransferReport | null>(null);

  const isTransferring = progress !== null;
  const namespaceNames = useMemo(
    () => new Map(namespaces.map((ns) => [ns.id, ns.name])),
    [namespaces],
  );
  const effectiveTargetId =
    targetId !== '' && namespaces.some((ns) => ns.id === targetId)
      ? targetId
      : (namespaces.find((ns) => ns.id !== initialSourceId)?.id ?? namespaces[0]?.id ?? '');
  const targetNamespace = namespaces.find((ns) => ns.id === effectiveTargetId);

  const needle = search.trim().toLocaleLowerCase();
  const projectList = useMemo(() => allProjects.data ?? [], [allProjects.data]);
  const visibleProjects = useMemo(
    () =>
      projectList.filter((project) => {
        if (sourceFilter !== '' && project.namespaceId !== sourceFilter) return false;
        if (needle !== '' && !project.name.toLocaleLowerCase().includes(needle)) return false;
        return true;
      }),
    [projectList, sourceFilter, needle],
  );

  // Only projects not already in the target namespace can be transferred there.
  const eligibleVisible = useMemo(
    () => visibleProjects.filter((project) => project.namespaceId !== effectiveTargetId),
    [visibleProjects, effectiveTargetId],
  );
  const selectedProjects = useMemo(
    () =>
      projectList.filter(
        (project) => selectedIds.has(project.id) && project.namespaceId !== effectiveTargetId,
      ),
    [projectList, selectedIds, effectiveTargetId],
  );
  const selectedVisibleCount = useMemo(
    () => eligibleVisible.filter((project) => selectedIds.has(project.id)).length,
    [eligibleVisible, selectedIds],
  );
  const hiddenSelectedCount = selectedProjects.length - selectedVisibleCount;
  const allEligibleVisibleSelected =
    eligibleVisible.length > 0 && eligibleVisible.every((project) => selectedIds.has(project.id));

  const toggleProject = (projectId: string) => {
    setReport(null);
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(projectId)) next.delete(projectId);
      else next.add(projectId);
      return next;
    });
  };

  const toggleAllVisible = () => {
    setReport(null);
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (allEligibleVisibleSelected) {
        for (const project of eligibleVisible) next.delete(project.id);
      } else {
        for (const project of eligibleVisible) next.add(project.id);
      }
      return next;
    });
  };

  const handleClose = () => {
    if (!isTransferring) onClose();
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (
      isTransferring ||
      allProjects.isFetching ||
      effectiveTargetId === '' ||
      selectedProjects.length === 0
    ) {
      return;
    }

    const batch: Project[] = [...selectedProjects];
    const targetName = targetNamespace?.name ?? 'the selected namespace';
    const failures: TransferFailure[] = [];
    const movedIds = new Set<string>();
    setReport(null);
    setProgress({ done: 0, total: batch.length });

    try {
      // Sequential moves avoid concurrent write contention on SQLite instances.
      for (let i = 0; i < batch.length; i += 1) {
        const project = batch[i];
        if (project === undefined) continue;
        try {
          await projectGateway.move(project.id, project.etag, effectiveTargetId);
          movedIds.add(project.id);
        } catch (error) {
          failures.push({
            projectId: project.id,
            projectName: project.name,
            reason: describeMoveFailure(error, targetName),
          });
        }
        setProgress({ done: i + 1, total: batch.length });
      }
    } finally {
      setProgress(null);
      await Promise.all([
        client.invalidateQueries({ queryKey: queryKeys.projects.all() }),
        client.invalidateQueries({ queryKey: queryKeys.namespaces.all() }),
        client.invalidateQueries({ queryKey: queryKeys.access.every() }),
      ]);
    }

    setSelectedIds((prev) => {
      const next = new Set(prev);
      for (const id of movedIds) next.delete(id);
      return next;
    });

    if (movedIds.size > 0 && failures.length === 0) {
      toast(
        `Transferred ${movedIds.size} ${movedIds.size === 1 ? 'project' : 'projects'} to ${targetName}`,
      );
      onClose();
      return;
    }

    setReport({
      movedCount: movedIds.size,
      targetName,
      failures,
    });
  };

  return (
    <Modal title="Transfer projects" size="wide" onClose={handleClose}>
      <form className="contents" onSubmit={(event) => void submit(event)}>
        <div className="modal-body stack">
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="labelled">
              Filter by source namespace
              <select
                className="control"
                value={sourceFilter}
                disabled={isTransferring}
                onChange={(event) => {
                  setSourceFilter(event.target.value);
                  setReport(null);
                }}
              >
                <option value="">All namespaces</option>
                {namespaces.map((ns) => (
                  <option key={ns.id} value={ns.id}>
                    {ns.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="labelled">
              Transfer selected to
              <select
                className="control"
                value={effectiveTargetId}
                disabled={isTransferring || namespaces.length < 2}
                onChange={(event) => {
                  setTargetId(event.target.value);
                  setReport(null);
                }}
              >
                {namespaces.map((ns) => (
                  <option key={ns.id} value={ns.id}>
                    {ns.name}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              type="search"
              className="control min-w-0 flex-1"
              placeholder="Search projects…"
              aria-label="Search projects"
              dir="auto"
              value={search}
              disabled={isTransferring}
              onChange={(event) => setSearch(event.target.value)}
            />
            <button
              type="button"
              className="button"
              disabled={isTransferring || eligibleVisible.length === 0}
              onClick={toggleAllVisible}
            >
              {allEligibleVisibleSelected ? 'Clear visible' : `Select visible (${eligibleVisible.length})`}
            </button>
            <button
              type="button"
              className="link-button"
              disabled={isTransferring || selectedIds.size === 0}
              onClick={() => {
                setSelectedIds(new Set());
                setReport(null);
              }}
            >
              Clear all
            </button>
          </div>

          <ErrorText errors={[allProjects.error]} />

          <div className="max-h-72 overflow-y-auto rounded-lg border border-[var(--line)]">
            {allProjects.isPending ? (
              <p className="p-4 text-sm text-[var(--dim)]">Loading all projects…</p>
            ) : allProjects.isError ? null : visibleProjects.length === 0 ? (
              <p className="p-4 text-sm text-[var(--dim)]">No matching projects found.</p>
            ) : (
              <ul className="divide-y divide-[var(--line)]">
                {visibleProjects.map((project) => {
                  const alreadyInTarget = project.namespaceId === effectiveTargetId;
                  const checked = !alreadyInTarget && selectedIds.has(project.id);
                  const currentNamespace = namespaceNames.get(project.namespaceId) ?? 'Unknown';
                  return (
                    <li key={project.id}>
                      <label
                        className={`flex items-center justify-between gap-3 px-3 py-2.5 text-sm ${
                          alreadyInTarget
                            ? 'cursor-not-allowed opacity-55'
                            : 'cursor-pointer hover:bg-[var(--sunk)]'
                        }`}
                      >
                        <span className="flex min-w-0 items-center gap-2.5">
                          <input
                            type="checkbox"
                            className="size-4 accent-[var(--strong)]"
                            checked={checked}
                            disabled={isTransferring || alreadyInTarget}
                            onChange={() => toggleProject(project.id)}
                          />
                          <span className="truncate font-medium" dir="auto">
                            <bdi>{project.name}</bdi>
                          </span>
                        </span>
                        <span className="flex shrink-0 items-center gap-2">
                          <span className="admin-badge max-w-36 truncate" title={currentNamespace} dir="auto">
                            <bdi>{currentNamespace}</bdi>
                          </span>
                          {alreadyInTarget ? (
                            <span className="text-xs text-[var(--dim)]">Already here</span>
                          ) : null}
                        </span>
                      </label>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          {namespaces.length < 2 ? (
            <p className="hint-text">Create at least one more namespace before transferring projects.</p>
          ) : (
            <div className="info-box" role="note">
              <Info aria-hidden />
              <div>
                <p>
                  People and teams who inherited a role from each project&apos;s current namespace
                  lose it there, and those with a role on{' '}
                  <bdi className="font-semibold">{targetNamespace?.name ?? 'the target namespace'}</bdi>{' '}
                  gain theirs. Project-specific access and owners stay intact.
                </p>
              </div>
            </div>
          )}

          {report === null ? null : (
            <div
              className="rounded-lg border p-3 text-sm"
              style={{
                borderColor: 'color-mix(in srgb, var(--danger) 35%, transparent)',
                background: 'color-mix(in srgb, var(--danger) 7%, transparent)',
              }}
              role="alert"
            >
              <p className="font-medium">
                Transferred {report.movedCount} {report.movedCount === 1 ? 'project' : 'projects'}{' '}
                to <bdi>{report.targetName}</bdi>. {report.failures.length}{' '}
                {report.failures.length === 1 ? 'project' : 'projects'} could not be moved:
              </p>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-xs">
                {report.failures.map((failure) => (
                  <li key={failure.projectId}>
                    <bdi className="font-semibold">{failure.projectName}</bdi>: {failure.reason}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <footer className="modal-foot flex-wrap justify-between gap-3">
          <span className="text-sm text-[var(--dim)]">
            {progress !== null
              ? `Transferring ${progress.done} of ${progress.total}…`
              : `${selectedProjects.length} selected${hiddenSelectedCount > 0 ? ` (${hiddenSelectedCount} hidden)` : ''}`}
          </span>
          <div className="flex items-center gap-2">
            <button type="button" className="button" disabled={isTransferring} onClick={handleClose}>
              Cancel
            </button>
            <button
              type="submit"
              className="button button-main"
              disabled={
                isTransferring ||
                allProjects.isFetching ||
                namespaces.length < 2 ||
                selectedProjects.length === 0
              }
            >
              <ArrowRightLeft className="size-4" />
              {progress !== null
                ? 'Transferring…'
                : `Transfer${selectedProjects.length > 0 ? ` (${selectedProjects.length})` : ''}`}
            </button>
          </div>
        </footer>
      </form>
    </Modal>
  );
}
