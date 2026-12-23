import { useAuth } from '../../context/AuthContext';

export function SettingsPage() {
  const { user, logout } = useAuth();

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="text-xl font-bold text-slate-900">Profile & Settings</h1>
        <p className="text-sm text-slate-500">Your AdBliss MGID Platform account details</p>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-4 text-sm">
        <div className="grid grid-cols-3 gap-2 py-2 border-b border-slate-100">
          <span className="text-slate-500">Name</span>
          <span className="col-span-2 font-medium text-slate-900">{user?.name}</span>
        </div>
        <div className="grid grid-cols-3 gap-2 py-2 border-b border-slate-100">
          <span className="text-slate-500">Email</span>
          <span className="col-span-2 font-medium text-slate-900">{user?.email}</span>
        </div>
        <div className="grid grid-cols-3 gap-2 py-2">
          <span className="text-slate-500">Role</span>
          <span className="col-span-2 font-medium text-slate-900 capitalize">{user?.role}</span>
        </div>

        <div className="pt-4">
          <button
            onClick={logout}
            className="px-4 py-2 rounded-lg bg-slate-900 text-white text-sm font-medium hover:bg-slate-800"
          >
            Sign Out
          </button>
        </div>
      </div>
    </div>
  );
}
