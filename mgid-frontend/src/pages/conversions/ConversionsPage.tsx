import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import { conversionsApi } from '../../api/conversions.api';
import { useAccount } from '../../context/AccountContext';
import { useToast } from '../../context/ToastContext';
import { AppApiError } from '../../api/client';
import { LoadingState, EmptyState, ErrorState } from '../../components/common/States';
import { Modal } from '../../components/common/Modal';

export function ConversionsPage() {
  const { selectedClientId } = useAccount();
  const { showToast } = useToast();
  const queryClient = useQueryClient();

  const [openCreate, setOpenCreate] = useState(false);
  const [type, setType] = useState<'url' | 'event' | 'postback'>('event');
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [categoryId, setCategoryId] = useState('1');
  const [eventName, setEventName] = useState('');
  const [urlValue, setUrlValue] = useState('');
  const [urlCondType, setUrlCondType] = useState<'starts' | 'contain' | 'ends'>('contain');

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['conversion-targets', selectedClientId],
    queryFn: () => conversionsApi.listTargets({ clientId: selectedClientId }),
    enabled: Boolean(selectedClientId)
  });

  const createMutation = useMutation({
    mutationFn: () => {
      const base = {
        type,
        name: name.trim(),
        description: description.trim() || null,
        categoryId: Number(categoryId)
      };
      const payload =
        type === 'url'
          ? { ...base, conditions: [{ type: urlCondType, value: urlValue.trim() }] }
          : { ...base, eventName: eventName.trim() };
      return conversionsApi.createTarget(payload, selectedClientId);
    },
    onSuccess: (res) => {
      showToast(`Target #${res.mgid.id} created`, 'success');
      setOpenCreate(false);
      setName('');
      setDescription('');
      setEventName('');
      setUrlValue('');
      queryClient.invalidateQueries({ queryKey: ['conversion-targets'] });
    },
    onError: (err) => {
      showToast(err instanceof AppApiError ? err.message : 'Failed to create target', 'error');
    }
  });

  const targets = data?.data || [];

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Conversion Targets</h1>
          <p className="text-sm text-slate-500">Manage URL, Event, and Postback conversion goals</p>
        </div>
        <button
          onClick={() => setOpenCreate(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 text-white text-sm font-medium hover:bg-blue-700"
        >
          <Plus className="w-4 h-4" /> Create Target
        </button>
      </div>

      {isLoading ? (
        <LoadingState />
      ) : isError ? (
        <ErrorState message={error instanceof AppApiError ? error.message : 'Failed to load targets'} onRetry={() => refetch()} />
      ) : targets.length === 0 ? (
        <EmptyState title="No conversion targets" description="Create your first URL, Event, or Postback target." />
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3 font-semibold">ID</th>
                <th className="px-4 py-3 font-semibold">Name</th>
                <th className="px-4 py-3 font-semibold">Type</th>
                <th className="px-4 py-3 font-semibold">Event / Condition</th>
                <th className="px-4 py-3 font-semibold">Category ID</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {targets.map((t) => (
                <tr key={t.id}>
                  <td className="px-4 py-3 font-mono text-xs">{t.id}</td>
                  <td className="px-4 py-3 font-medium text-slate-900">{t.name}</td>
                  <td className="px-4 py-3 uppercase text-xs font-semibold text-blue-700">{t.type}</td>
                  <td className="px-4 py-3 text-slate-600 font-mono text-xs">
                    {t.type === 'url'
                      ? `${t.urlCondition?.type || ''}: ${t.urlCondition?.value || ''}`
                      : t.eventName || '—'}
                  </td>
                  <td className="px-4 py-3">{t.categoryId ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={openCreate} title="Create Conversion Target" onClose={() => setOpenCreate(false)}>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            createMutation.mutate();
          }}
          className="space-y-4"
        >
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Target Type</label>
            <select value={type} onChange={(e) => setType(e.target.value as typeof type)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm">
              <option value="event">Event</option>
              <option value="postback">Postback</option>
              <option value="url">URL</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Name *</label>
            <input required value={name} onChange={(e) => setName(e.target.value)} maxLength={100} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Category ID *</label>
            <input type="number" required value={categoryId} onChange={(e) => setCategoryId(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
          </div>
          {type === 'url' ? (
            <div className="grid grid-cols-3 gap-2">
              <select value={urlCondType} onChange={(e) => setUrlCondType(e.target.value as typeof urlCondType)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm">
                <option value="contain">Contains</option>
                <option value="starts">Starts with</option>
                <option value="ends">Ends with</option>
              </select>
              <input required value={urlValue} onChange={(e) => setUrlValue(e.target.value)} placeholder="/thank-you" className="col-span-2 rounded-lg border border-slate-300 px-3 py-2 text-sm" />
            </div>
          ) : (
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Event Name *</label>
              <input required value={eventName} onChange={(e) => setEventName(e.target.value)} pattern="[A-Za-z0-9-_]{1,100}" placeholder="purchase" className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
            </div>
          )}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Description</label>
            <input value={description} onChange={(e) => setDescription(e.target.value)} maxLength={150} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setOpenCreate(false)} className="px-4 py-2 rounded-lg border border-slate-200 text-sm">
              Cancel
            </button>
            <button type="submit" disabled={createMutation.isPending} className="px-4 py-2 rounded-lg bg-blue-600 text-white text-sm font-medium disabled:opacity-50">
              {createMutation.isPending ? 'Creating...' : 'Create'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
