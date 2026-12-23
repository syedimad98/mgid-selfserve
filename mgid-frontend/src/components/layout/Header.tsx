import { useAccount } from '../../context/AccountContext';
import { useAuth } from '../../context/AuthContext';
import { StatusBadge } from '../common/StatusBadge';

export function Header() {
  const { user } = useAuth();
  const { accounts, selectedClientId, setSelectedClientId, selectedAccount } = useAccount();

  return (
    <header className="h-16 bg-white border-b border-slate-200 px-6 flex items-center justify-between shrink-0">
      <div className="flex items-center gap-3">
        {accounts.length > 0 ? (
          <div className="flex items-center gap-2.5">
            <span className="text-xs font-medium text-slate-500">MGID Account:</span>
            <select
              value={selectedClientId || ''}
              onChange={(e) => setSelectedClientId(Number(e.target.value))}
              className="text-sm font-medium border border-slate-200 rounded-lg px-2.5 py-1.5 bg-slate-50 text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              {accounts.map((acc) => (
                <option key={acc.clientId} value={acc.clientId}>
                  Client #{acc.clientId}
                </option>
              ))}
            </select>
            {selectedAccount && <StatusBadge status={selectedAccount.connectionStatus} />}
          </div>
        ) : (
          <span className="text-xs text-amber-700 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-full font-medium">
            No MGID account connected
          </span>
        )}
      </div>

      <div className="flex items-center gap-3">
        <div className="text-right hidden sm:block">
          <p className="text-sm font-medium text-slate-900">{user?.name}</p>
          <p className="text-xs text-slate-500">{user?.email}</p>
        </div>
        <div className="w-9 h-9 rounded-full bg-blue-600 text-white flex items-center justify-center text-sm font-semibold">
          {user?.name?.charAt(0)?.toUpperCase() || 'U'}
        </div>
      </div>
    </header>
  );
}
