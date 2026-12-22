import { FormEvent, useCallback, useEffect, useMemo, useState } from 'react';

import {
  EmployeeTimesheetProjectCodesDocument,
  OrgChartDocument,
  SetEmployeeTimesheetProjectsDocument,
  TimesheetProjectCatalogueDocument,
  ViewerEmployeeIdDocument,
  type OrgChartQuery,
  type ViewerEmployeeIdQuery,
} from '../../api/graphql/graphql';
import { createPermissionService } from '../../auth/permissionService';
import Button from '../../components/common/Button';
import Card from '../../components/common/Card';
import FeedbackToast from '../../components/common/FeedbackToast';
import PageHeader from '../../components/common/PageHeader';
import PageInformation from '../../components/common/PageInformation';
import Select from '../../components/common/Select';
import { useAuth } from '../../contexts/AuthContext';
import { useFeedbackState } from '../../hooks/useFeedbackState';
import { useGraphClient } from '../../hooks/useGraphClient';
import { graphQlUserMessage } from '../../utils/graphqlUserMessage';

const HrTimesheetProjectAssignmentsPage = () => {
  const { clientSession } = useAuth();
  const client = useGraphClient('client');
  /** Matches subgraph `orgChart`: ALL employee scope or elevated HR-style permissions. */
  const seesCompanyWideEmployeeDirectory = useMemo(() => {
    const empScope = clientSession?.resourceScopes?.employee?.trim().toUpperCase();
    if (empScope === 'ALL') return true;
    const permissions = createPermissionService(clientSession);
    return (
      permissions.canCapability('action.timesheet.manage') ||
      permissions.canCapability('route.hr.people')
    );
  }, [clientSession]);

  const [orgRows, setOrgRows] = useState<NonNullable<OrgChartQuery['orgChart']>>([]);
  const [viewerEmpId, setViewerEmpId] = useState<string | null>(null);
  const [catalog, setCatalog] = useState<{ code: string; name: string }[]>([]);
  const [employeeId, setEmployeeId] = useState('');
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [loadingCodes, setLoadingCodes] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useFeedbackState<string | null>(null, 'success');
  const [error, setError] = useFeedbackState<string | null>(null, 'error');

  const assigneeRows = useMemo(() => {
    const rows = [...(orgRows ?? [])];
    rows.sort((a, b) =>
      (a.fullName ?? '').localeCompare(b.fullName ?? '', undefined, { sensitivity: 'base' })
    );

    if (seesCompanyWideEmployeeDirectory) {
      return rows;
    }

    const vid = viewerEmpId?.trim();
    if (vid) {
      return rows.filter((r) => r.employeeId !== vid);
    }
    return rows;
  }, [orgRows, seesCompanyWideEmployeeDirectory, viewerEmpId]);

  const reloadBase = useCallback(async () => {
    const loadCatalog = async () => {
      const rows: { code: string; name: string }[] = [];
      for (let offset = 0; ; offset += 100) {
        const result = await client.request(TimesheetProjectCatalogueDocument, {
          offset,
          limit: 100,
        });
        rows.push(...result.timesheetProjectCatalogue);
        if (result.timesheetProjectCatalogue.length < 100) return rows;
      }
    };
    const [orgR, catalog, viewerR] = await Promise.all([
      client.request<OrgChartQuery>(OrgChartDocument, { limit: 500 }),
      loadCatalog(),
      client.request<ViewerEmployeeIdQuery>(ViewerEmployeeIdDocument).catch(() => null),
    ]);
    setOrgRows(orgR.orgChart ?? []);
    setCatalog(catalog);
    setViewerEmpId(viewerR?.viewerEmployeeId?.trim() || null);
  }, [client]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        setLoading(true);
        setError(null);
        await reloadBase();
      } catch (e) {
        if (!cancelled) {
          setError(graphQlUserMessage(e));
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [reloadBase, setError]);

  useEffect(() => {
    const allowed = new Set(assigneeRows.map((r) => r.employeeId));
    if (employeeId.trim() && !allowed.has(employeeId.trim())) {
      setEmployeeId('');
      setSelected(new Set());
      setMessage(null);
    }
  }, [assigneeRows, employeeId, setMessage]);

  useEffect(() => {
    if (!employeeId.trim()) {
      setSelected(new Set());
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        setLoadingCodes(true);
        const r = await client.request(EmployeeTimesheetProjectCodesDocument, {
          employeeId: employeeId.trim(),
        });
        const codes = r.employeeTimesheetProjectCodes ?? [];
        if (!cancelled)
          setSelected(new Set(codes.map((c) => c.trim().toUpperCase()).filter(Boolean)));
      } catch (e) {
        if (!cancelled) {
          setSelected(new Set());
          setError(graphQlUserMessage(e));
        }
      } finally {
        if (!cancelled) setLoadingCodes(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [client, employeeId, setError]);

  const employeeOptions = useMemo(() => {
    return [
      { value: '', label: loading ? 'Loading...' : '- Select Employee -' },
      ...assigneeRows.map((r) => ({
        value: r.employeeId,
        label: `${r.fullName}${r.employeeCode ? ` (${r.employeeCode})` : ''}`,
      })),
    ];
  }, [assigneeRows, loading]);

  const toggleCode = (code: string) => {
    const u = code.trim().toUpperCase();
    if (!u) return;
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(u)) next.delete(u);
      else next.add(u);
      return next;
    });
    setMessage(null);
  };

  const save = async (e: FormEvent) => {
    e.preventDefault();
    if (!employeeId.trim()) return;
    setSaving(true);
    setMessage(null);
    setError(null);
    try {
      await client.request(SetEmployeeTimesheetProjectsDocument, {
        employeeId: employeeId.trim(),
        projectCodes: [...selected].sort((a, b) => a.localeCompare(b)),
      });
      setMessage('Saved. Empty selection means all catalog projects are allowed.');
    } catch (err) {
      setError(graphQlUserMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const unrestricted = employeeId.trim().length > 0 && selected.size === 0 && !loadingCodes;

  return (
    <div className="space-y-4">
      <PageHeader title="Timesheets — Project access" />
      <Card>
        <PageInformation title="Project access">
          <p>
            Restrict which projects an employee can log hours against. Leave none selected and save
            to allow <strong>all</strong> active catalog projects.
          </p>
        </PageInformation>
        {!seesCompanyWideEmployeeDirectory && (
          <PageInformation title="Employee visibility">
            <p className="mb-4 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700 dark:border-slate-600 dark:bg-slate-900/50 dark:text-slate-300">
              Your employee list follows <strong>org chart visibility</strong>: everyone who reports
              to you (directly or indirectly) appears here—excluding yourself. Users with{' '}
              <span className="font-mono">timesheet:manage</span> or{' '}
              <span className="font-mono">employee:write</span> see the whole company directory.
            </p>
          </PageInformation>
        )}
        {seesCompanyWideEmployeeDirectory && (
          <PageInformation title="Employee visibility">
            <p className="mb-4 rounded-lg border border-emerald-200/80 bg-emerald-50/90 px-3 py-2 text-xs text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-100">
              HR / admin directory access: <strong>all employees</strong> in scope are listed—same
              source as the org chart.
            </p>
          </PageInformation>
        )}
        {loading ? (
          <p className="text-sm text-gray-500">Loading...</p>
        ) : (
          <form
            className="space-y-4"
            onSubmit={(ev) => void save(ev)}
            data-tour-anchor="hr-timesheet-assignments.editor"
          >
            {error && (
              <FeedbackToast variant={'error'} messageKey={error}>
                {error}
              </FeedbackToast>
            )}
            {message && (
              <FeedbackToast variant={'success'} messageKey={message}>
                {message}
              </FeedbackToast>
            )}

            <Select
              label="Employee"
              value={employeeId}
              onChange={(ev) => {
                setEmployeeId(ev.target.value);
                setMessage(null);
                setError(null);
              }}
              options={employeeOptions}
              fullWidth
            />

            {employeeId.trim() ? (
              <>
                {loadingCodes ? (
                  <p className="text-sm text-gray-500">Loading Current Assignments...</p>
                ) : (
                  <>
                    {unrestricted && (
                      <p className="text-sm text-gray-600 dark:text-gray-400">
                        No assignments selected. In open mode this employee may use any active
                        project. In assigned-only mode, no assignments means no permitted project.
                      </p>
                    )}
                    <div className="max-h-72 space-y-2 overflow-y-auto rounded-lg border border-gray-200 p-3 dark:border-gray-700">
                      {catalog.length === 0 ? (
                        <p className="text-sm text-gray-500">
                          No projects in catalog — add them under Admin → Timesheet Settings.
                        </p>
                      ) : (
                        catalog.map((p) => {
                          const u = p.code.trim().toUpperCase();
                          const checked = selected.has(u);
                          return (
                            <label
                              key={p.code}
                              className="flex cursor-pointer items-center gap-2 text-sm text-gray-800 dark:text-gray-200"
                            >
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => toggleCode(p.code)}
                                className="rounded border-gray-300 text-primary-600 focus:ring-primary-500 dark:border-gray-600"
                              />
                              <span>
                                {p.code} — {p.name}
                              </span>
                            </label>
                          );
                        })
                      )}
                    </div>
                  </>
                )}
                <Button type="submit" variant="primary" disabled={saving || loadingCodes}>
                  {saving ? 'Saving...' : 'Save Assignments'}
                </Button>
              </>
            ) : null}
          </form>
        )}
      </Card>
    </div>
  );
};

export default HrTimesheetProjectAssignmentsPage;
