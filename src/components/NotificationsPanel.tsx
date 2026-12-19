import {Bell, CheckCheck, Info} from 'lucide-react';
import {useGatePass} from '../context/GatePassContext';
import {UserRole} from '../types/gatePass';

export function NotificationsPanel() {
  const {currentUser, notifications, markNotificationRead, markAllNotificationsRead} =
    useGatePass();

  if (!currentUser) return null;

  const relevant = notifications.filter((n) => {
    if (currentUser.role === UserRole.STUDENT) {
      return (
        (n.targetRole === UserRole.STUDENT || n.targetRole === 'parent_demo') &&
        (!n.targetUserId || n.targetUserId === currentUser.id)
      );
    }
    return n.targetRole === currentUser.role;
  });

  const unreadCount = relevant.filter((n) => !n.read).length;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5">
        <div>
          <h2 className="font-display text-lg font-bold text-[#142440]">In-App Notifications</h2>
          <p className="mt-0.5 text-sm text-slate-600">
            Real-time status updates across student requests, faculty approvals, and gate exits.
          </p>
        </div>
        <button
          type="button"
          onClick={() => markAllNotificationsRead(currentUser.role)}
          disabled={unreadCount === 0}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#142440] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#1B2D4A] disabled:opacity-40 cursor-pointer"
        >
          <CheckCheck className="h-4 w-4 text-[#FFD21F]" />
          Mark All Read ({unreadCount})
        </button>
      </div>

      {currentUser.role === UserRole.STUDENT && (
        <div className="flex items-start gap-3 rounded-xl border border-slate-200 bg-white px-5 py-4 text-xs text-slate-600">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#142440]" />
          <p>
            <strong>Demo Notice on Parent Notifications:</strong> Parent alerts shown below are
            simulated in-app notifications for hackathon demonstration. No external SMS, WhatsApp,
            or email messages are transmitted, and parent acknowledgment remains separate from
            faculty approval.
          </p>
        </div>
      )}

      {relevant.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-12 text-center">
          <Bell className="mx-auto h-10 w-10 text-slate-300" />
          <p className="mt-3 font-display text-base font-semibold text-[#142440]">
            No notifications right now
          </p>
          <p className="mt-1 text-sm text-slate-500">
            Updates will appear here when gate pass activity occurs.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {relevant.map((notif) => (
            <div
              key={notif.id}
              onClick={() => markNotificationRead(notif.id)}
              className={`cursor-pointer rounded-xl border p-5 transition-colors ${
                notif.read
                  ? 'border-slate-200 bg-white'
                  : 'border-amber-300 bg-amber-50/40'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="font-display text-sm font-bold text-[#142440]">
                    {notif.title}
                  </span>
                  {notif.isParentDemo && (
                    <span className="rounded-md border border-slate-300 bg-[#F3F4F6] px-2 py-0.5 text-[11px] font-semibold text-[#142440]">
                      Simulated Parent Notification (Demo)
                    </span>
                  )}
                  {!notif.read && (
                    <span className="rounded bg-[#FFD21F] px-2 py-0.5 text-[10px] font-bold text-[#142440]">
                      New
                    </span>
                  )}
                </div>
                <span className="font-mono text-xs text-slate-500 tabular-nums">
                  {new Date(notif.createdAt).toLocaleString([], {
                    dateStyle: 'medium',
                    timeStyle: 'short',
                  })}
                </span>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-[#263247]">{notif.message}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
