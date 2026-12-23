import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Megaphone,
  Image as ImageIcon,
  Layers,
  BarChart3,
  LineChart,
  PieChart,
  Target,
  Crosshair,
  Link2,
  Settings,
  LogOut,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

interface SidebarProps {
  collapsed: boolean;
  onToggle: () => void;
}

const navGroups = [
  {
    label: 'Main',
    items: [{ to: '/', label: 'Dashboard', icon: LayoutDashboard }]
  },
  {
    label: 'Advertising Management',
    items: [
      { to: '/campaigns', label: 'Campaigns', icon: Megaphone },
      { to: '/teasers', label: 'Teasers', icon: Layers }
    ]
  },
  {
    label: 'Analytics',
    items: [
      { to: '/reporting', label: 'Reporting', icon: BarChart3 },
      { to: '/statistics/campaigns', label: 'Campaign Statistics', icon: LineChart },
      { to: '/statistics/teasers', label: 'Teaser Statistics', icon: PieChart }
    ]
  },
  {
    label: 'Account',
    items: [
      { to: '/settings', label: 'Profile / Settings', icon: Settings }
    ]
  }
];

export function Sidebar({ collapsed, onToggle }: SidebarProps) {
  const { logout } = useAuth();

  return (
    <aside
      className={`bg-slate-950 text-slate-300 flex flex-col border-r border-slate-800 transition-all duration-200 shrink-0 ${
        collapsed ? 'w-16' : 'w-64'
      }`}
    >
      <div className="h-16 flex items-center justify-between px-4 border-b border-slate-800">
        {!collapsed && (
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center text-white font-bold text-sm">
              A
            </div>
            <div>
              <span className="text-white font-semibold text-sm tracking-tight block">AdBliss</span>
              <span className="text-[10px] uppercase tracking-wider text-blue-400 font-medium block">
                MGID Platform
              </span>
            </div>
          </div>
        )}
        <button
          onClick={onToggle}
          className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 ml-auto"
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto py-4 px-2.5 space-y-5">
        {navGroups.map((group) => (
          <div key={group.label}>
            {!collapsed && (
              <p className="px-3 mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                {group.label}
              </p>
            )}
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.to === '/'}
                    className={({ isActive }) =>
                      `flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                        isActive
                          ? 'bg-blue-600 text-white'
                          : 'text-slate-300 hover:text-white hover:bg-slate-900'
                      }`
                    }
                    title={collapsed ? item.label : undefined}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    {!collapsed && <span className="truncate">{item.label}</span>}
                  </NavLink>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="p-2.5 border-t border-slate-800">
        <button
          onClick={logout}
          className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium text-slate-300 hover:text-white hover:bg-slate-900 transition-colors"
          title={collapsed ? 'Logout' : undefined}
        >
          <LogOut className="w-4 h-4 shrink-0" />
          {!collapsed && <span>Logout</span>}
        </button>
      </div>
    </aside>
  );
}
