import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ShieldCheck, RefreshCw, KeyRound } from 'lucide-react';
import { accountsApi } from '../../api/accounts.api';
import { useAccount } from '../../context/AccountContext';
import { useToast } from '../../context/ToastContext';
import { AppApiError } from '../../api/client';
import { StatusBadge } from '../../components/common/StatusBadge';

const credentialsSchema = z.object({
  clientId: z.coerce.number().int().positive('Client ID must be a positive number'),
  apiToken: z.string().trim().min(1, 'API Token is required')
});

type CredentialsForm = z.infer<typeof credentialsSchema>;

export function MgidAccountPage() {
  const { accounts, refetchAccounts } = useAccount();
  const { showToast } = useToast();
  const [testingId, setTestingId] = useState<number | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting }
  } = useForm<CredentialsForm>({
    resolver: zodResolver(credentialsSchema)
  });

  const onSave = async (values: CredentialsForm) => {
    try {
      await accountsApi.saveCredentials(values);
      showToast('MGID credentials saved securely', 'success');
      reset();
      refetchAccounts();
    } catch (err) {
      showToast(err instanceof AppApiError ? err.message : 'Failed to save credentials', 'error');
    }
  };

  const handleTest = async (clientId: number) => {
    setTestingId(clientId);
    try {
      const res = await accountsApi.testConnection(clientId);
      showToast(`Connected to Client #${clientId} (${res.sampleCampaignCount} campaigns found)`, 'success');
      refetchAccounts();
    } catch (err) {
      showToast(err instanceof AppApiError ? err.message : 'Connection test failed', 'error');
      refetchAccounts();
    } finally {
      setTestingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-900">MGID Account</h1>
        <p className="text-sm text-slate-500">
          Connect your MGID Ads v2.0 account using your numeric Client ID and Bearer API Token.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-slate-200 p-6">
          <div className="flex items-center gap-2 mb-4">
            <KeyRound className="w-5 h-5 text-blue-600" />
            <h2 className="text-base font-semibold text-slate-900">Save / Update Credentials</h2>
          </div>

          <form onSubmit={handleSubmit(onSave)} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">MGID Client ID</label>
              <input
                type="number"
                {...register('clientId')}
                placeholder="e.g. 840871"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              {errors.clientId && <p className="text-xs text-rose-600 mt-1">{errors.clientId.message}</p>}
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">MGID API Token</label>
              <input
                type="password"
                {...register('apiToken')}
                placeholder="Paste your MGID Bearer token"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              {errors.apiToken && <p className="text-xs text-rose-600 mt-1">{errors.apiToken.message}</p>}
              <p className="text-xs text-slate-500 mt-1">
                Tokens are encrypted at rest (AES-256-GCM) and never returned in API responses.
              </p>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="px-4 py-2 rounded-lg bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 disabled:opacity-50"
            >
              {isSubmitting ? 'Saving...' : 'Save Credentials'}
            </button>
          </form>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-6">
          <div className="flex items-center gap-2 mb-4">
            <ShieldCheck className="w-5 h-5 text-emerald-600" />
            <h2 className="text-base font-semibold text-slate-900">Connected Accounts</h2>
          </div>

          {accounts.length === 0 ? (
            <p className="text-sm text-slate-500">No MGID accounts saved yet.</p>
          ) : (
            <div className="space-y-3">
              {accounts.map((acc) => (
                <div key={acc.id} className="border border-slate-200 rounded-lg p-4 flex items-center justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-slate-900">Client #{acc.clientId}</span>
                      <StatusBadge status={acc.connectionStatus} />
                    </div>
                    <p className="text-xs text-slate-500 mt-1">
                      Last checked:{' '}
                      {acc.lastConnectionCheck ? new Date(acc.lastConnectionCheck).toLocaleString() : 'Never'}
                    </p>
                    {acc.lastConnectionError && (
                      <p className="text-xs text-rose-600 mt-1">Error: {acc.lastConnectionError}</p>
                    )}
                  </div>
                  <button
                    onClick={() => handleTest(acc.clientId)}
                    disabled={testingId === acc.clientId}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${testingId === acc.clientId ? 'animate-spin' : ''}`} />
                    {testingId === acc.clientId ? 'Testing...' : 'Test Connection'}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
