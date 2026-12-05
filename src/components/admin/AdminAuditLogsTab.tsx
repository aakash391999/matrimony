import React, { useMemo, useState } from 'react';
import { ClipboardList, Search } from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';
import type {
  AdminAuditAction,
  AdminAuditLogRecord,
  AdminMemberRecord,
} from '../../types/vowelle';

interface AdminAuditLogsTabProps {
  logs: AdminAuditLogRecord[];
  members: AdminMemberRecord[];
}

const AUDIT_ACTIONS: AdminAuditAction[] = [
  'verify_member',
  'update_status',
  'update_tier',
  'assign_role',
  'approve_photo',
  'reject_photo',
  'add_master_data',
  'update_master_data',
  'delete_master_data',
  'concierge_introduce',
];

function actionBadgeStyle(action: string): string {
  if (action === 'reject_photo' || action === 'delete_master_data' || action === 'update_status') {
    return 'bg-[#FDECEC] text-[#B8001F] border-[#F5B8C2]';
  }
  if (action === 'verify_member' || action === 'approve_photo' || action === 'concierge_introduce') {
    return 'bg-[#EBF7F0] text-[#1F7A52] border-[#BCE3CE]';
  }
  if (action === 'assign_role' || action === 'update_tier') {
    return 'bg-[#1E1B18] text-[#E5C55C] border-[#C5A059]';
  }
  return 'bg-[#FBF9F5] text-[#1E1B18] border-[#E8DED4]';
}

function formatAuditTime(ms: number): string {
  if (!ms) return 'Pending';
  try {
    return new Date(ms).toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '—';
  }
}

export const AdminAuditLogsTab: React.FC<AdminAuditLogsTabProps> = ({ logs, members }) => {
  const { t } = useLanguage();
  const [actionFilter, setActionFilter] = useState<'all' | string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const memberNameByUid = useMemo(() => {
    const map = new Map<string, string>();
    for (const m of members) {
      map.set(m.uid, m.name);
    }
    return map;
  }, [members]);

  const sortedAndFiltered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return [...logs]
      .sort((a, b) => b.createdAtMs - a.createdAtMs)
      .filter((log) => {
        if (actionFilter !== 'all' && log.action !== actionFilter) return false;
        if (q.length > 0) {
          const targetName = memberNameByUid.get(log.targetUid) ?? '';
          const metaStr = JSON.stringify(log.metadata ?? {});
          const haystack = [
            log.adminEmail,
            log.adminId,
            log.action,
            log.targetUid,
            targetName,
            metaStr,
          ]
            .join(' ')
            .toLowerCase();
          if (!haystack.includes(q)) return false;
        }
        return true;
      });
  }, [actionFilter, logs, memberNameByUid, searchQuery]);

  return (
    <div data-testid="admin-audit-logs-tab" className="space-y-5">
      <div className="bg-white border border-[#E8DED4] rounded-2xl p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <ClipboardList className="w-4 h-4 text-[#8C1C30]" />
              <h2 className="font-editorial text-xl text-[#8C1C30]">
                {t('admin.auditLogs.title')}
              </h2>
            </div>
            <p className="text-xs text-[#6B4C51]">{t('admin.auditLogs.subtitle')}</p>
          </div>
          <span className="text-xs text-[#6B4C51] tabular-nums">
            Showing {sortedAndFiltered.length} of {logs.length} logs
          </span>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#6B4C51] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              data-testid="admin-audit-search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search admin email, action, target UID, or metadata..."
              className="w-full min-h-[42px] pl-10 pr-3 rounded-xl border border-[#E8DED4] bg-[#FBF9F5] text-sm text-[#1E1B18]"
            />
          </div>

          <select
            aria-label="Filter by audit action"
            data-testid="admin-audit-action-filter"
            value={actionFilter}
            onChange={(e) => setActionFilter(e.target.value)}
            className="min-h-[42px] px-3 rounded-xl border border-[#E8DED4] bg-[#FBF9F5] text-sm text-[#1E1B18]"
          >
            <option value="all">Action: All</option>
            {AUDIT_ACTIONS.map((action) => (
              <option key={action} value={action}>
                {action.replace(/_/g, ' ')}
              </option>
            ))}
          </select>
        </div>
      </div>

      {sortedAndFiltered.length === 0 ? (
        <div className="bg-white border border-[#E8DED4] rounded-2xl p-10 text-center space-y-2">
          <p className="font-editorial text-xl text-[#1E1B18]">No audit log entries found</p>
          <p className="text-sm text-[#6B4C51]">
            Administrative actions across verification, photo moderation, master data, roles, and concierge matches appear here.
          </p>
        </div>
      ) : (
        <div className="bg-white border border-[#E8DED4] rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E8DED4] bg-[#FBF9F5] text-[11px] uppercase tracking-wider text-[#6B4C51]">
                  <th className="py-3 px-4 font-semibold">Timestamp</th>
                  <th className="py-3 px-3 font-semibold">Action</th>
                  <th className="py-3 px-3 font-semibold">Staff Actor</th>
                  <th className="py-3 px-3 font-semibold">Target</th>
                  <th className="py-3 px-4 font-semibold">Metadata</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0E2E4] text-xs">
                {sortedAndFiltered.map((log) => {
                  const targetName = memberNameByUid.get(log.targetUid);
                  return (
                    <tr
                      key={log.id}
                      data-testid={`admin-audit-row-${log.id}`}
                      className="hover:bg-[#FBF9F5]/70 align-top"
                    >
                      <td className="py-3 px-4 text-[#6B4C51] whitespace-nowrap tabular-nums">
                        {formatAuditTime(log.createdAtMs)}
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <span
                          className={`inline-flex px-2.5 py-0.5 rounded-full border text-[11px] font-medium capitalize ${actionBadgeStyle(
                            log.action
                          )}`}
                        >
                          {log.action.replace(/_/g, ' ')}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-[#1E1B18]">
                        <p className="font-medium">{log.adminEmail || '—'}</p>
                        <p className="text-[11px] text-[#6B4C51]">{log.adminId}</p>
                      </td>
                      <td className="py-3 px-3 text-[#1E1B18]">
                        {targetName && <p className="font-medium">{targetName}</p>}
                        <p className="text-[11px] text-[#6B4C51] font-mono break-all">
                          {log.targetUid}
                        </p>
                      </td>
                      <td className="py-3 px-4 text-[#6B4C51] max-w-xs">
                        <code className="text-[11px] break-all">
                          {Object.keys(log.metadata).length > 0
                            ? JSON.stringify(log.metadata)
                            : '—'}
                        </code>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
