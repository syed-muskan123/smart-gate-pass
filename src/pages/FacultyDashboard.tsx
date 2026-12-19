import {
  Bell,
  CheckCircle2,
  ClipboardList,
  Clock,
  History,
  LayoutDashboard,
  Phone,
  Search,
  User,
  X,
  XCircle,
} from 'lucide-react';
import {useMemo, useState} from 'react';
import {toast} from 'sonner';
import {DashboardLayout, SidebarItem} from '../components/Layout/DashboardLayout';
import {NotificationsPanel} from '../components/NotificationsPanel';
import {StatusBadge} from '../components/StatusBadge';
import {useGatePass} from '../context/GatePassContext';
import {GatePassRequest, PassStatus} from '../types/gatePass';

type FacultyTab =
  | 'overview'
  | 'pending'
  | 'all'
  | 'history'
  | 'notifications'
  | 'profile';

const TAB_TITLES: Record<FacultyTab, string> = {
  overview: 'Faculty Dashboard',
  pending: 'Pending Approvals',
  all: 'All Gate Pass Requests',
  history: 'Approval History',
  notifications: 'Notifications',
  profile: 'Faculty Profile',
};

export default function FacultyDashboard() {
  const {currentUser, requests, notifications, approveRequest, rejectRequest} = useGatePass();
  const [activeTab, setActiveTab] = useState<FacultyTab>('overview');
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [selectedRequest, setSelectedRequest] = useState<GatePassRequest | null>(null);
  const [remarks, setRemarks] = useState('');

  if (!currentUser) return null;

  const stats = useMemo(
    () => ({
      total: requests.length,
      pending: requests.filter((r) => r.status === PassStatus.PENDING).length,
      approved: requests.filter(
        (r) => r.status === PassStatus.APPROVED || r.status === PassStatus.EXITED,
      ).length,
      rejected: requests.filter((r) => r.status === PassStatus.REJECTED).length,
    }),
    [requests],
  );

  const pendingRequests = useMemo(
    () => requests.filter((r) => r.status === PassStatus.PENDING),
    [requests],
  );

  const reviewedHistory = useMemo(
    () => requests.filter((r) => r.status !== PassStatus.PENDING),
    [requests],
  );

  const filteredAllRequests = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return requests.filter((r) => {
      const matchesStatus = statusFilter === 'ALL' || r.status === statusFilter;
      const matchesQuery =
        !q ||
        r.studentName.toLowerCase().includes(q) ||
        r.rollNumber.toLowerCase().includes(q) ||
        r.id.toLowerCase().includes(q) ||
        r.department.toLowerCase().includes(q);
      return matchesStatus && matchesQuery;
    });
  }, [requests, statusFilter, searchTerm]);

  const unreadNotifications = notifications.filter(
    (n) => !n.read && n.targetRole === currentUser.role,
  ).length;

  const sidebarItems: SidebarItem[] = [
    {id: 'overview', label: 'Dashboard', icon: LayoutDashboard},
    {id: 'pending', label: 'Pending Requests', icon: Clock, badgeCount: stats.pending},
    {id: 'all', label: 'All Requests', icon: ClipboardList},
    {id: 'history', label: 'Approval History', icon: History},
    {
      id: 'notifications',
      label: 'Notifications',
      icon: Bell,
      badgeCount: unreadNotifications,
    },
    {id: 'profile', label: 'Profile', icon: User},
  ];

  const openDetails = (req: GatePassRequest) => {
    setSelectedRequest(req);
    setRemarks(req.facultyRemarks ?? '');
  };

  const handleApprove = async () => {
    if (!selectedRequest) return;
    try {
      const updated = await approveRequest(selectedRequest.id, remarks);
      if (updated) {
        toast.success(
          `Approved request ${updated.id}. Digital Pass ${updated.passId} generated for ${updated.studentName}.`,
        );
        setSelectedRequest(null);
        setRemarks('');
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to approve request.');
    }
  };

  const handleReject = async () => {
    if (!selectedRequest) return;
    try {
      const updated = await rejectRequest(selectedRequest.id, remarks);
      if (updated) {
        toast.info(`Rejected request ${updated.id} for ${updated.studentName}.`);
        setSelectedRequest(null);
        setRemarks('');
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to reject request.');
    }
  };

  const renderPendingTable = (rows: GatePassRequest[]) => {
    if (rows.length === 0) {
      return (
        <div className="p-12 text-center">
          <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-500" />
          <p className="mt-3 font-display text-base font-semibold text-[#142440]">
            All Caught Up — No Pending Requests
          </p>
          <p className="mt-1 text-sm text-slate-500">
            New student gate pass applications will appear here immediately.
          </p>
        </div>
      );
    }

    return (
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-[#F3F4F6]/70 text-xs font-semibold uppercase tracking-wider text-slate-600">
            <tr>
              <th className="px-5 py-3">Student Name</th>
              <th className="px-5 py-3">Roll Number</th>
              <th className="px-5 py-3">Department</th>
              <th className="px-5 py-3">Year</th>
              <th className="px-5 py-3">Reason for Leaving</th>
              <th className="px-5 py-3">Requested Date</th>
              <th className="px-5 py-3">Departure Time</th>
              <th className="px-5 py-3">Request ID</th>
              <th className="px-5 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((req) => (
              <tr key={req.id} className="hover:bg-slate-50/70">
                <td className="px-5 py-3.5 font-semibold text-[#142440] whitespace-nowrap">
                  {req.studentName}
                </td>
                <td className="px-5 py-3.5 font-mono text-xs text-[#263247] tabular-nums whitespace-nowrap">
                  {req.rollNumber}
                </td>
                <td className="px-5 py-3.5 text-xs text-slate-600">{req.department}</td>
                <td className="px-5 py-3.5 text-xs text-slate-600 whitespace-nowrap">
                  {req.yearOfStudy}
                </td>
                <td className="px-5 py-3.5 text-[#263247]">{req.reasonDisplay}</td>
                <td className="px-5 py-3.5 font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                  {req.dateOfLeaving}
                </td>
                <td className="px-5 py-3.5 font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                  {req.departureTime}
                </td>
                <td className="px-5 py-3.5 font-mono text-xs font-semibold text-[#142440] tabular-nums whitespace-nowrap">
                  {req.id}
                </td>
                <td className="px-5 py-3.5 text-right whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => openDetails(req)}
                    className="rounded-md bg-[#FFD21F] px-3.5 py-1.5 text-xs font-bold text-[#142440] transition-colors hover:bg-[#f2c40d] cursor-pointer"
                  >
                    View Details
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  };

  return (
    <DashboardLayout
      roleLabel="Faculty Advisor"
      items={sidebarItems}
      activeTab={activeTab}
      onSelectTab={(id) => setActiveTab(id as FacultyTab)}
      pageTitle={TAB_TITLES[activeTab]}
      notificationsTabId="notifications"
    >
      {/* OVERVIEW TAB */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          {/* KPI Cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Total Requests
                </p>
                <ClipboardList className="h-4 w-4 text-[#142440]" />
              </div>
              <p className="mt-3 font-display text-3xl font-bold text-[#142440] tabular-nums">
                {stats.total}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Pending Approvals
                </p>
                <Clock className="h-4 w-4 text-amber-600" />
              </div>
              <p className="mt-3 font-display text-3xl font-bold text-amber-700 tabular-nums">
                {stats.pending}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Approved Requests
                </p>
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              </div>
              <p className="mt-3 font-display text-3xl font-bold text-emerald-700 tabular-nums">
                {stats.approved}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Rejected Requests
                </p>
                <XCircle className="h-4 w-4 text-rose-600" />
              </div>
              <p className="mt-3 font-display text-3xl font-bold text-rose-700 tabular-nums">
                {stats.rejected}
              </p>
            </div>
          </div>

          {/* Pending Requests Table */}
          <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-6 py-4">
              <div>
                <h2 className="font-display text-base font-bold text-[#142440]">
                  Pending Gate Pass Approvals
                </h2>
                <p className="text-xs text-slate-500">
                  Inspect student details, parent contact, and approve or reject requests digitally.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab('all')}
                className="text-xs font-semibold text-[#142440] hover:underline cursor-pointer"
              >
                View All Requests
              </button>
            </div>
            {renderPendingTable(pendingRequests)}
          </div>
        </div>
      )}

      {/* PENDING TAB */}
      {activeTab === 'pending' && (
        <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
          <div className="border-b border-slate-200 px-6 py-4">
            <h2 className="font-display text-base font-bold text-[#142440]">
              Awaiting Your Review ({pendingRequests.length})
            </h2>
          </div>
          {renderPendingTable(pendingRequests)}
        </div>
      )}

      {/* ALL REQUESTS TAB */}
      {activeTab === 'all' && (
        <div className="space-y-4">
          <div className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center">
            <div className="flex flex-wrap items-center gap-1.5 rounded-lg bg-[#F3F4F6] p-1">
              {['ALL', PassStatus.PENDING, PassStatus.APPROVED, PassStatus.REJECTED, PassStatus.EXITED].map(
                (st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setStatusFilter(st)}
                    className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                      statusFilter === st
                        ? 'bg-[#142440] text-white'
                        : 'text-[#263247] hover:bg-white'
                    }`}
                  >
                    {st === 'ALL' ? 'All' : st}
                  </button>
                ),
              )}
            </div>
            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search student, roll, ID..."
                className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-xs text-[#142440] focus:border-[#142440] focus:outline-none"
              />
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 bg-[#F3F4F6]/70 text-xs font-semibold uppercase tracking-wider text-slate-600">
                  <tr>
                    <th className="px-5 py-3">Request ID</th>
                    <th className="px-5 py-3">Student</th>
                    <th className="px-5 py-3">Department</th>
                    <th className="px-5 py-3">Reason</th>
                    <th className="px-5 py-3">Date &amp; Time</th>
                    <th className="px-5 py-3">Status</th>
                    <th className="px-5 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredAllRequests.map((req) => (
                    <tr key={req.id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3.5 font-mono text-xs font-semibold text-[#142440] tabular-nums whitespace-nowrap">
                        {req.id}
                      </td>
                      <td className="px-5 py-3.5 whitespace-nowrap">
                        <p className="font-semibold text-[#142440]">{req.studentName}</p>
                        <p className="font-mono text-xs text-slate-500">{req.rollNumber}</p>
                      </td>
                      <td className="px-5 py-3.5 text-xs text-slate-600">{req.department}</td>
                      <td className="px-5 py-3.5 text-[#263247]">{req.reasonDisplay}</td>
                      <td className="px-5 py-3.5 font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                        {req.dateOfLeaving} · {req.departureTime}
                      </td>
                      <td className="px-5 py-3.5">
                        <StatusBadge status={req.status} />
                      </td>
                      <td className="px-5 py-3.5 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => openDetails(req)}
                          className="rounded-md bg-[#142440] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#1B2D4A] cursor-pointer"
                        >
                          View Details
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* APPROVAL HISTORY TAB */}
      {activeTab === 'history' && (
        <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
          <div className="border-b border-slate-200 px-6 py-4">
            <h2 className="font-display text-base font-bold text-[#142440]">
              Reviewed Requests &amp; Decisions ({reviewedHistory.length})
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-[#F3F4F6]/70 text-xs font-semibold uppercase tracking-wider text-slate-600">
                <tr>
                  <th className="px-5 py-3">Request / Pass ID</th>
                  <th className="px-5 py-3">Student</th>
                  <th className="px-5 py-3">Decision</th>
                  <th className="px-5 py-3">Remarks</th>
                  <th className="px-5 py-3">Reviewed At</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {reviewedHistory.map((req) => (
                  <tr key={req.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5 font-mono text-xs tabular-nums whitespace-nowrap">
                      <p className="font-semibold text-[#142440]">{req.id}</p>
                      {req.passId && <p className="text-slate-500">{req.passId}</p>}
                    </td>
                    <td className="px-5 py-3.5 whitespace-nowrap">
                      <p className="font-semibold text-[#142440]">{req.studentName}</p>
                      <p className="font-mono text-xs text-slate-500">{req.rollNumber}</p>
                    </td>
                    <td className="px-5 py-3.5">
                      <StatusBadge status={req.status} />
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-600 max-w-xs">
                      {req.facultyRemarks ?? '—'}
                    </td>
                    <td className="px-5 py-3.5 font-mono text-xs text-slate-500 tabular-nums whitespace-nowrap">
                      {req.reviewedAt
                        ? new Date(req.reviewedAt).toLocaleString([], {
                            dateStyle: 'medium',
                            timeStyle: 'short',
                          })
                        : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'notifications' && <NotificationsPanel />}

      {activeTab === 'profile' && (
        <div className="mx-auto max-w-2xl rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
          <div className="flex items-center gap-4 border-b border-slate-100 pb-6">
            <img
              src={currentUser.avatarUrl}
              alt={currentUser.name}
              referrerPolicy="no-referrer"
              className="h-16 w-16 rounded-full border-2 border-[#FFD21F] object-cover"
            />
            <div>
              <h2 className="font-display text-xl font-bold text-[#142440]">{currentUser.name}</h2>
              <p className="text-sm text-slate-600">{currentUser.designation}</p>
            </div>
          </div>
          <dl className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 text-sm">
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Faculty Code
              </dt>
              <dd className="mt-1 font-mono font-semibold text-[#142440]">
                {currentUser.facultyCode}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Email
              </dt>
              <dd className="mt-1 font-medium text-[#263247]">{currentUser.email}</dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Department
              </dt>
              <dd className="mt-1 font-medium text-[#263247]">{currentUser.department}</dd>
            </div>
          </dl>
        </div>
      )}

      {/* REQUEST DETAILS & APPROVAL MODAL */}
      {selectedRequest && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 overflow-y-auto">
          <div className="w-full max-w-xl rounded-xl border border-slate-200 bg-white shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between bg-[#142440] px-6 py-4 text-white">
              <div>
                <p className="font-mono text-xs text-[#FFD21F]">{selectedRequest.id}</p>
                <h3 className="font-display text-lg font-bold">Gate Pass Request Details</h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedRequest(null)}
                className="rounded-md p-1 text-slate-300 hover:bg-white/10 hover:text-white cursor-pointer"
                aria-label="Close modal"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
                <div>
                  <p className="font-display text-lg font-bold text-[#142440]">
                    {selectedRequest.studentName}
                  </p>
                  <p className="text-xs text-slate-600">
                    {selectedRequest.rollNumber} · {selectedRequest.department} ·{' '}
                    {selectedRequest.yearOfStudy}
                  </p>
                </div>
                <StatusBadge status={selectedRequest.status} />
              </div>

              <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2 text-sm">
                <div className="sm:col-span-2">
                  <dt className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Reason for Leaving
                  </dt>
                  <dd className="mt-1 font-medium text-[#142440]">
                    {selectedRequest.reasonDisplay}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Requested Departure Date
                  </dt>
                  <dd className="mt-1 font-mono font-semibold text-[#142440]">
                    {selectedRequest.dateOfLeaving}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Expected Departure Time
                  </dt>
                  <dd className="mt-1 font-mono font-semibold text-[#142440]">
                    {selectedRequest.departureTime}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Parent Contact Number
                  </dt>
                  <dd className="mt-1 flex items-center gap-1.5 font-mono font-semibold text-[#142440]">
                    <Phone className="h-3.5 w-3.5 text-slate-400" />
                    {selectedRequest.parentContact}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Submitted At
                  </dt>
                  <dd className="mt-1 font-mono text-xs text-slate-600">
                    {new Date(selectedRequest.submittedAt).toLocaleString([], {
                      dateStyle: 'medium',
                      timeStyle: 'short',
                    })}
                  </dd>
                </div>
              </dl>

              {selectedRequest.status === PassStatus.PENDING ? (
                <div className="border-t border-slate-100 pt-4 space-y-4">
                  <div>
                    <label
                      htmlFor="faculty-remarks"
                      className="block text-xs font-semibold uppercase tracking-wider text-[#263247]"
                    >
                      Faculty Remarks (Optional)
                    </label>
                    <textarea
                      id="faculty-remarks"
                      rows={2}
                      value={remarks}
                      onChange={(e) => setRemarks(e.target.value)}
                      placeholder="Add instructions or reason for decision..."
                      className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-[#142440] focus:border-[#142440] focus:outline-none"
                    />
                  </div>
                  <div className="flex flex-wrap items-center justify-end gap-3">
                    <button
                      type="button"
                      onClick={handleReject}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-rose-300 bg-rose-50 px-5 py-2.5 text-xs font-bold text-rose-800 transition-colors hover:bg-rose-100 cursor-pointer"
                    >
                      <XCircle className="h-4 w-4" />
                      Reject Request
                    </button>
                    <button
                      type="button"
                      onClick={handleApprove}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#FFD21F] px-6 py-2.5 text-xs font-bold text-[#142440] shadow-xs transition-colors hover:bg-[#f2c40d] cursor-pointer"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      Approve Request
                    </button>
                  </div>
                </div>
              ) : (
                <div className="border-t border-slate-100 pt-4 text-xs text-slate-600 space-y-1">
                  <p>
                    <strong>Reviewed by:</strong> {selectedRequest.reviewedByName}
                  </p>
                  {selectedRequest.passId && (
                    <p>
                      <strong>Generated Digital Pass ID:</strong>{' '}
                      <span className="font-mono font-semibold text-[#142440]">
                        {selectedRequest.passId}
                      </span>
                    </p>
                  )}
                  {selectedRequest.facultyRemarks && (
                    <p>
                      <strong>Remarks:</strong> {selectedRequest.facultyRemarks}
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
