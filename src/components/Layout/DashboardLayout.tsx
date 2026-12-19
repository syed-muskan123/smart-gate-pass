import {Bell, Database, LogOut, Menu, ShieldCheck, X} from 'lucide-react';
import React, {useState} from 'react';
import {Link, useNavigate} from 'react-router-dom';
import {useGatePass} from '../../context/GatePassContext';
import {UserRole} from '../../types/gatePass';

export interface SidebarItem {
  id: string;
  label: string;
  icon: React.ComponentType<{className?: string}>;
  badgeCount?: number;
}

interface DashboardLayoutProps {
  roleLabel: string;
  items: SidebarItem[];
  activeTab: string;
  onSelectTab: (tabId: string) => void;
  pageTitle: string;
  notificationsTabId?: string;
  children: React.ReactNode;
}

export function DashboardLayout({
  roleLabel,
  items,
  activeTab,
  onSelectTab,
  pageTitle,
  notificationsTabId,
  children,
}: DashboardLayoutProps) {
  const {
    currentUser,
    isCloudMode,
    isAdminUser,
    requests,
    switchCloudAdminRole,
    seedFirestoreSampleData,
    logout,
    notifications,
    markNotificationRead,
    markAllNotificationsRead,
  } = useGatePass();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [bellOpen, setBellOpen] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const navigate = useNavigate();

  if (!currentUser) return null;

  const userNotifications = notifications.filter((n) => {
    if (currentUser.role === UserRole.STUDENT) {
      return (
        (n.targetRole === UserRole.STUDENT || n.targetRole === 'parent_demo') &&
        (!n.targetUserId || n.targetUserId === currentUser.id)
      );
    }
    return n.targetRole === currentUser.role;
  });

  const unreadCount = userNotifications.filter((n) => !n.read).length;

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const handleRoleSwitch = async (nextRole: UserRole) => {
    await switchCloudAdminRole(nextRole);
    navigate(`/${nextRole}`);
  };

  const handleSeed = async () => {
    setSeeding(true);
    await seedFirestoreSampleData();
    setSeeding(false);
  };

  return (
    <div className="min-h-screen flex bg-[#F3F4F6] text-[#263247]">
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-40 bg-black/50 lg:hidden"
          aria-hidden="true"
        />
      )}

      {/* Navy Sidebar */}
      <aside
        className={`no-print fixed inset-y-0 left-0 z-50 flex w-64 flex-col bg-[#142440] text-white transition-transform duration-200 lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <Link to="/" className="flex items-center gap-2.5 text-white">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#FFD21F] text-[#142440]">
              <ShieldCheck className="h-5 w-5" />
            </span>
            <div>
              <p className="font-display text-sm font-bold leading-tight">Smart Gate Pass</p>
              <p className="text-[11px] font-medium text-[#FFD21F]">{roleLabel}</p>
            </div>
          </Link>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="rounded-md p-1 text-slate-300 hover:bg-white/10 lg:hidden cursor-pointer"
            aria-label="Close sidebar"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-5">
          {items.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onSelectTab(item.id);
                  setSidebarOpen(false);
                }}
                className={`flex w-full items-center justify-between rounded-lg px-3.5 py-2.5 text-left text-sm font-medium transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-[#FFD21F] text-[#142440] font-bold shadow-xs'
                    : 'text-slate-200 hover:bg-[#1B2D4A] hover:text-white'
                }`}
              >
                <span className="flex items-center gap-3 truncate">
                  <Icon
                    className={`h-4 w-4 shrink-0 ${isActive ? 'text-[#142440]' : 'text-slate-300'}`}
                  />
                  <span className="truncate">{item.label}</span>
                </span>
                {typeof item.badgeCount === 'number' && item.badgeCount > 0 && (
                  <span
                    className={`ml-2 rounded-md px-2 py-0.5 font-mono text-[11px] font-bold tabular-nums ${
                      isActive ? 'bg-[#142440] text-[#FFD21F]' : 'bg-[#FFD21F] text-[#142440]'
                    }`}
                  >
                    {item.badgeCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Admin Live Cloud Role Switcher (strictly authorized for bootstrapped admin) */}
        {isCloudMode && isAdminUser && (
          <div className="mx-3 mb-3 rounded-lg border border-white/15 bg-[#1B2D4A] p-3">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-[#FFD21F]">
              Firestore Role View
            </p>
            <div className="mt-2 grid grid-cols-3 gap-1">
              {[UserRole.STUDENT, UserRole.FACULTY, UserRole.SECURITY].map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => void handleRoleSwitch(r)}
                  className={`rounded px-1.5 py-1 text-[11px] font-semibold capitalize transition-colors cursor-pointer ${
                    currentUser.role === r
                      ? 'bg-[#FFD21F] text-[#142440]'
                      : 'bg-white/10 text-slate-200 hover:bg-white/20'
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>
            {requests.length === 0 && (
              <button
                type="button"
                disabled={seeding}
                onClick={() => void handleSeed()}
                className="mt-2.5 flex w-full items-center justify-center gap-1.5 rounded bg-white/15 px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-white/25 disabled:opacity-50 cursor-pointer"
              >
                <Database className="h-3 w-3 text-[#FFD21F]" />
                {seeding ? 'Seeding...' : 'Seed Sample Passes'}
              </button>
            )}
          </div>
        )}

        {/* Bottom User Profile & Logout */}
        <div className="border-t border-white/10 p-4">
          <div className="flex items-center gap-3">
            <img
              src={currentUser.avatarUrl}
              alt={currentUser.name}
              referrerPolicy="no-referrer"
              className="h-9 w-9 rounded-full object-cover border border-white/20 shrink-0"
            />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-white">{currentUser.name}</p>
              <p className="truncate text-xs text-slate-300">
                {isCloudMode ? 'Cloud Firestore' : 'Local Demo'} · {currentUser.department}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => void handleLogout()}
            className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg border border-white/15 bg-[#1B2D4A] px-3 py-2 text-xs font-semibold text-slate-100 transition-colors hover:bg-white/10 cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5 text-[#FFD21F]" />
            Logout
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar */}
        <header className="no-print sticky top-0 z-30 flex items-center justify-between gap-4 border-b border-slate-200 bg-white px-4 py-3.5 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation menu"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-[#142440] hover:bg-slate-50 lg:hidden cursor-pointer"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <p className="text-xs font-medium text-slate-500">
                Smart Gate Pass · {roleLabel}
              </p>
              <h1 className="truncate font-display text-lg font-bold text-[#142440] sm:text-xl">
                {pageTitle}
              </h1>
            </div>
          </div>

          <div className="relative flex items-center gap-3 shrink-0">
            {/* Notification Bell Popover */}
            <button
              type="button"
              onClick={() => setBellOpen((prev) => !prev)}
              aria-label="Toggle notifications"
              className="relative inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-white text-[#142440] transition-colors hover:bg-slate-50 cursor-pointer"
            >
              <Bell className="h-4.5 w-4.5" />
              {unreadCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#FFD21F] px-1 font-mono text-[10px] font-bold text-[#142440] tabular-nums">
                  {unreadCount}
                </span>
              )}
            </button>

            {bellOpen && (
              <div className="absolute right-0 top-12 z-50 w-80 sm:w-96 rounded-xl border border-slate-200 bg-white p-4 shadow-xl">
                <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                  <h2 className="font-display text-sm font-bold text-[#142440]">
                    Notifications ({unreadCount} unread)
                  </h2>
                  <button
                    type="button"
                    onClick={() => void markAllNotificationsRead(currentUser.role)}
                    className="text-xs font-semibold text-[#1B2D4A] hover:underline cursor-pointer"
                  >
                    Mark all read
                  </button>
                </div>
                <div className="mt-3 max-h-72 space-y-2.5 overflow-y-auto pr-1">
                  {userNotifications.length === 0 ? (
                    <p className="py-6 text-center text-xs text-slate-500">
                      No notifications yet.
                    </p>
                  ) : (
                    userNotifications.slice(0, 5).map((notif) => (
                      <div
                        key={notif.id}
                        onClick={() => void markNotificationRead(notif.id)}
                        className={`cursor-pointer rounded-lg border p-3 text-xs transition-colors ${
                          notif.read
                            ? 'border-slate-100 bg-white text-slate-600'
                            : 'border-amber-200 bg-amber-50/50 text-[#142440]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold">{notif.title}</span>
                          {notif.isParentDemo && (
                            <span className="rounded bg-slate-200 px-1.5 py-0.5 text-[10px] font-semibold text-[#142440]">
                              Demo Parent Alert
                            </span>
                          )}
                        </div>
                        <p className="mt-1 leading-relaxed">{notif.message}</p>
                      </div>
                    ))
                  )}
                </div>
                {notificationsTabId && (
                  <button
                    type="button"
                    onClick={() => {
                      setBellOpen(false);
                      onSelectTab(notificationsTabId);
                    }}
                    className="mt-3 w-full rounded-lg bg-[#142440] py-2 text-xs font-semibold text-white hover:bg-[#1B2D4A] cursor-pointer"
                  >
                    View All Notifications
                  </button>
                )}
              </div>
            )}
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
