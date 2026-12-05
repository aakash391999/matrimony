import React, { useMemo, useState } from 'react';
import {
  Check,
  Database,
  Edit3,
  Lock,
  Plus,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';
import {
  createMasterDataItem,
  deleteMasterDataItem,
  seedDefaultMasterData,
  updateMasterDataItem,
} from '../../services/adminService';
import { MASTER_DATA_TYPES } from '../../services/masterDataService';
import type {
  MasterDataItem,
  MasterDataType,
  ToastItem,
} from '../../types/vowelle';
import { ConfirmationDialog } from '../ui/Primitives';

interface AdminMasterDataTabProps {
  items: MasterDataItem[];
  isFullAdmin: boolean;
  currentUid: string;
  currentEmail: string | null;
  onToast: (message: string, tone?: ToastItem['tone']) => void;
}

const TYPE_LABELS: Record<MasterDataType, string> = {
  religion: 'Religion',
  community: 'Community',
  city: 'City',
  country: 'Country',
  mother_tongue: 'Mother Tongue',
  education: 'Education',
  profession: 'Profession',
  lifestyle_tag: 'Lifestyle Tag',
  diet: 'Diet',
  marital_status: 'Marital Status',
};

export const AdminMasterDataTab: React.FC<AdminMasterDataTabProps> = ({
  items,
  isFullAdmin,
  currentUid,
  currentEmail,
  onToast,
}) => {
  const { t } = useLanguage();
  const [typeFilter, setTypeFilter] = useState<'all' | MasterDataType>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Add item form state
  const [newType, setNewType] = useState<MasterDataType>('city');
  const [newValue, setNewValue] = useState('');
  const [newSortOrder, setNewSortOrder] = useState('100');
  const [adding, setAdding] = useState(false);
  const [seeding, setSeeding] = useState(false);

  // Inline edit state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState('');
  const [editSortOrder, setEditSortOrder] = useState('100');
  const [savingId, setSavingId] = useState<string | null>(null);

  // Delete confirmation
  const [deleteTarget, setDeleteTarget] = useState<MasterDataItem | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const visibleItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items.filter((item) => {
      if (item.isDeleted) return false;
      if (typeFilter !== 'all' && item.type !== typeFilter) return false;
      if (q && !item.value.toLowerCase().includes(q) && !item.type.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [items, searchQuery, typeFilter]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isFullAdmin) return;
    const cleanVal = newValue.trim();
    if (!cleanVal) {
      setErrorMsg('Please enter a label value.');
      return;
    }
    setAdding(true);
    setErrorMsg(null);
    try {
      await createMasterDataItem({
        type: newType,
        value: cleanVal,
        sortOrder: Number(newSortOrder) || 100,
        isActive: true,
        adminUid: currentUid,
        adminEmail: currentEmail,
      });
      setNewValue('');
      onToast(`Added "${cleanVal}" to ${TYPE_LABELS[newType]}.`, 'gold');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to add master data item.';
      setErrorMsg(msg);
      onToast(msg, 'burgundy');
    } finally {
      setAdding(false);
    }
  };

  const handleSeedDefaults = async () => {
    if (!isFullAdmin) return;
    setSeeding(true);
    setErrorMsg(null);
    try {
      const count = await seedDefaultMasterData(currentUid, currentEmail);
      onToast(
        count > 0
          ? `Seeded ${count} default taxonomy entries into /masterData.`
          : 'Default taxonomy is already present in /masterData.',
        'gold'
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to seed default taxonomy.';
      setErrorMsg(msg);
      onToast(msg, 'burgundy');
    } finally {
      setSeeding(false);
    }
  };

  const handleToggleActive = async (item: MasterDataItem) => {
    if (!isFullAdmin) return;
    setSavingId(item.id);
    setErrorMsg(null);
    try {
      await updateMasterDataItem({
        itemId: item.id,
        type: item.type,
        value: item.value,
        isActive: !item.isActive,
        sortOrder: item.sortOrder,
        adminUid: currentUid,
        adminEmail: currentEmail,
      });
      onToast(
        `${item.value} marked ${!item.isActive ? 'active' : 'inactive'}.`,
        'gold'
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to update item status.';
      setErrorMsg(msg);
      onToast(msg, 'burgundy');
    } finally {
      setSavingId(null);
    }
  };

  const startEdit = (item: MasterDataItem) => {
    setEditingId(item.id);
    setEditValue(item.value);
    setEditSortOrder(String(item.sortOrder));
  };

  const handleSaveEdit = async (item: MasterDataItem) => {
    if (!isFullAdmin) return;
    const cleanVal = editValue.trim();
    if (!cleanVal) {
      setErrorMsg('Value cannot be empty.');
      return;
    }
    setSavingId(item.id);
    setErrorMsg(null);
    try {
      await updateMasterDataItem({
        itemId: item.id,
        type: item.type,
        value: cleanVal,
        isActive: item.isActive,
        sortOrder: Number(editSortOrder) || 0,
        adminUid: currentUid,
        adminEmail: currentEmail,
      });
      setEditingId(null);
      onToast(`Updated "${cleanVal}".`, 'gold');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to save master data item.';
      setErrorMsg(msg);
      onToast(msg, 'burgundy');
    } finally {
      setSavingId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!isFullAdmin || !deleteTarget) return;
    const target = deleteTarget;
    setSavingId(target.id);
    setDeleteTarget(null);
    setErrorMsg(null);
    try {
      await deleteMasterDataItem({
        itemId: target.id,
        type: target.type,
        value: target.value,
        adminUid: currentUid,
        adminEmail: currentEmail,
      });
      onToast(`Removed "${target.value}" from active taxonomy.`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to delete master data item.';
      setErrorMsg(msg);
      onToast(msg, 'burgundy');
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div data-testid="admin-master-data-tab" className="space-y-5">
      {/* Header + Seed */}
      <div className="bg-white border border-[#E8DED4] rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Database className="w-4 h-4 text-[#8C1C30]" />
            <h2 className="font-editorial text-xl text-[#8C1C30]">
              {t('admin.masterData.title')}
            </h2>
          </div>
          <p className="text-xs text-[#6B4C51]">{t('admin.masterData.subtitle')}</p>
        </div>

        {isFullAdmin ? (
          <button
            type="button"
            data-testid="admin-master-seed-btn"
            onClick={() => void handleSeedDefaults()}
            disabled={seeding}
            className="self-start sm:self-auto min-h-[42px] px-4 rounded-xl bg-[#1E1B18] text-[#E5C55C] border border-[#C5A059] text-xs sm:text-sm font-semibold hover:bg-[#332E29] disabled:opacity-60 inline-flex items-center gap-2 cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
            <span>{seeding ? 'Seeding...' : t('admin.masterData.seedDefault')}</span>
          </button>
        ) : (
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#F5F2EE] border border-[#E4DCD5] text-xs font-medium text-[#6B4C51]">
            <Lock className="w-3.5 h-3.5" />
            <span>Read-only for moderator</span>
          </span>
        )}
      </div>

      {!isFullAdmin && (
        <div
          data-testid="admin-master-readonly-notice"
          className="p-3.5 rounded-xl bg-[#FDF6E7] border border-[#E5C55C]/60 text-xs text-[#8C6B14] flex items-center gap-2"
        >
          <Lock className="w-4 h-4 shrink-0" />
          <span>
            Taxonomy mutations are restricted to Admin and Superadmin roles. You may inspect active entries below.
          </span>
        </div>
      )}

      {errorMsg && (
        <div
          role="alert"
          className="p-4 rounded-2xl bg-[#FDECEC] border border-[#F5B8C2] text-xs text-[#8C1C30]"
        >
          {errorMsg}
        </div>
      )}

      {/* Add Form (Admin / Superadmin only) */}
      {isFullAdmin && (
        <form
          data-testid="admin-master-add-form"
          onSubmit={(e) => void handleAdd(e)}
          className="bg-white border border-[#E8DED4] rounded-2xl p-4 sm:p-5 space-y-3"
        >
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[#6B4C51]">
            Add Master Data Entry
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <select
              aria-label="Master data category"
              data-testid="admin-master-add-type"
              value={newType}
              onChange={(e) => setNewType(e.target.value as MasterDataType)}
              className="min-h-[44px] px-3 rounded-xl border border-[#E8DED4] bg-[#FBF9F5] text-sm text-[#1E1B18]"
            >
              {MASTER_DATA_TYPES.map((type) => (
                <option key={type} value={type}>
                  {TYPE_LABELS[type]}
                </option>
              ))}
            </select>

            <input
              type="text"
              maxLength={80}
              data-testid="admin-master-add-value"
              value={newValue}
              onChange={(e) => setNewValue(e.target.value)}
              placeholder="Value (e.g. Udaipur, Architecture)"
              className="sm:col-span-2 min-h-[44px] px-3.5 rounded-xl border border-[#E8DED4] bg-[#FBF9F5] text-sm text-[#1E1B18]"
            />

            <div className="flex gap-2">
              <input
                type="number"
                min={0}
                max={10000}
                aria-label="Sort order"
                data-testid="admin-master-add-sort"
                value={newSortOrder}
                onChange={(e) => setNewSortOrder(e.target.value)}
                className="w-24 min-h-[44px] px-3 rounded-xl border border-[#E8DED4] bg-[#FBF9F5] text-sm text-[#1E1B18] tabular-nums"
              />
              <button
                type="submit"
                data-testid="admin-master-add-submit"
                disabled={adding}
                className="flex-1 min-h-[44px] px-4 rounded-xl bg-[#8C1C30] text-white text-xs sm:text-sm font-semibold hover:bg-[#6E1424] disabled:opacity-60 inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>{adding ? 'Adding...' : 'Add'}</span>
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Filter & Search Toolbar */}
      <div className="bg-white border border-[#E8DED4] rounded-2xl p-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#6B4C51] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            data-testid="admin-master-search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter taxonomy values..."
            className="w-full min-h-[42px] pl-10 pr-3 rounded-xl border border-[#E8DED4] bg-[#FBF9F5] text-sm text-[#1E1B18]"
          />
        </div>

        <select
          aria-label="Filter by taxonomy category"
          data-testid="admin-master-type-filter"
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value as 'all' | MasterDataType)}
          className="min-h-[42px] px-3 rounded-xl border border-[#E8DED4] bg-[#FBF9F5] text-sm text-[#1E1B18]"
        >
          <option value="all">All Categories ({items.filter((i) => !i.isDeleted).length})</option>
          {MASTER_DATA_TYPES.map((type) => (
            <option key={type} value={type}>
              {TYPE_LABELS[type]}
            </option>
          ))}
        </select>
      </div>

      {/* Items List */}
      {visibleItems.length === 0 ? (
        <div className="bg-white border border-[#E8DED4] rounded-2xl p-10 text-center space-y-2">
          <p className="font-editorial text-xl text-[#1E1B18]">No master data entries</p>
          <p className="text-sm text-[#6B4C51]">
            {isFullAdmin
              ? 'Use "Seed Default Taxonomy" above or add custom values to populate /masterData.'
              : 'No matching entries exist in /masterData yet.'}
          </p>
        </div>
      ) : (
        <div className="bg-white border border-[#E8DED4] rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E8DED4] bg-[#FBF9F5] text-[11px] uppercase tracking-wider text-[#6B4C51]">
                  <th className="py-3 px-4 font-semibold">Category</th>
                  <th className="py-3 px-3 font-semibold">Value</th>
                  <th className="py-3 px-3 font-semibold">Sort Order</th>
                  <th className="py-3 px-3 font-semibold">Status</th>
                  {isFullAdmin && <th className="py-3 px-4 text-right font-semibold">Actions</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0E2E4] text-sm">
                {visibleItems.map((item) => {
                  const isEditing = editingId === item.id;
                  const isBusy = savingId === item.id;
                  return (
                    <tr
                      key={item.id}
                      data-testid={`admin-master-row-${item.id}`}
                      className="hover:bg-[#FBF9F5]/70"
                    >
                      <td className="py-3 px-4">
                        <span className="inline-flex px-2.5 py-0.5 rounded-md bg-[#FBF9F5] border border-[#E8DED4] text-xs font-medium text-[#1E1B18]">
                          {TYPE_LABELS[item.type]}
                        </span>
                      </td>
                      <td className="py-3 px-3 font-medium text-[#1E1B18]">
                        {isEditing ? (
                          <input
                            type="text"
                            maxLength={80}
                            value={editValue}
                            onChange={(e) => setEditValue(e.target.value)}
                            className="w-full min-h-[36px] px-2.5 rounded-lg border border-[#C5A059] bg-white text-sm"
                          />
                        ) : (
                          item.value
                        )}
                      </td>
                      <td className="py-3 px-3 text-xs text-[#6B4C51] tabular-nums">
                        {isEditing ? (
                          <input
                            type="number"
                            min={0}
                            max={10000}
                            value={editSortOrder}
                            onChange={(e) => setEditSortOrder(e.target.value)}
                            className="w-20 min-h-[36px] px-2.5 rounded-lg border border-[#C5A059] bg-white text-xs tabular-nums"
                          />
                        ) : (
                          item.sortOrder
                        )}
                      </td>
                      <td className="py-3 px-3">
                        <button
                          type="button"
                          disabled={!isFullAdmin || isBusy}
                          onClick={() => void handleToggleActive(item)}
                          className={`inline-flex px-2.5 py-0.5 rounded-full border text-[11px] font-medium ${
                            item.isActive
                              ? 'bg-[#EBF7F0] text-[#1F7A52] border-[#BCE3CE]'
                              : 'bg-[#F5F2EE] text-[#6B4C51] border-[#E4DCD5]'
                          } ${isFullAdmin ? 'cursor-pointer hover:opacity-80' : 'cursor-default'}`}
                        >
                          {item.isActive ? 'Active' : 'Inactive'}
                        </button>
                      </td>
                      {isFullAdmin && (
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          {isEditing ? (
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => void handleSaveEdit(item)}
                                aria-label={`Save ${item.value}`}
                                className="min-h-[34px] px-2.5 rounded-lg bg-[#1F7A52] text-white text-xs font-medium inline-flex items-center gap-1 cursor-pointer"
                              >
                                <Check className="w-3.5 h-3.5" />
                                <span>Save</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingId(null)}
                                aria-label="Cancel edit"
                                className="min-h-[34px] px-2.5 rounded-lg border border-[#E8DED4] bg-white text-xs text-[#6B4C51] inline-flex items-center gap-1 cursor-pointer"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ) : (
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => startEdit(item)}
                                aria-label={`Edit ${item.value}`}
                                className="min-h-[34px] px-2.5 rounded-lg border border-[#E8DED4] bg-white text-xs text-[#1E1B18] hover:border-[#C5A059] inline-flex items-center gap-1 cursor-pointer"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                                <span>Edit</span>
                              </button>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => setDeleteTarget(item)}
                                aria-label={`Delete ${item.value}`}
                                className="min-h-[34px] px-2.5 rounded-lg border border-[#F5B8C2] bg-[#FDECEC] text-xs text-[#B8001F] hover:bg-[#FAD6DC] inline-flex items-center gap-1 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          )}
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <ConfirmationDialog
        open={Boolean(deleteTarget)}
        title={`Remove "${deleteTarget?.value ?? ''}"?`}
        description="This marks the entry as deleted in /masterData and records an audit log entry. Existing member profiles retain their current values."
        confirmLabel="Remove Entry"
        tone="burgundy"
        onConfirm={() => void handleConfirmDelete()}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
