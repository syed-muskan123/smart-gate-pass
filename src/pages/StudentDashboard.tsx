import {
  ArrowLeft,
  Bell,
  CheckCircle2,
  ClipboardList,
  Clock,
  FilePlus2,
  LayoutDashboard,
  QrCode,
  Search,
  User,
  X,
  XCircle,
} from 'lucide-react';
import {FormEvent, useMemo, useState} from 'react';
import {toast} from 'sonner';
import {DigitalPassCard} from '../components/DigitalPassCard';
import {DashboardLayout, SidebarItem} from '../components/Layout/DashboardLayout';
import {NotificationsPanel} from '../components/NotificationsPanel';
import {StatusBadge} from '../components/StatusBadge';
import {useGatePass} from '../context/GatePassContext';
import {GatePassRequest, LeaveReasonOption, PassStatus} from '../types/gatePass';

type StudentTab =
  | 'overview'
  | 'apply'
  | 'requests'
  | 'digital-pass'
  | 'notifications'
  | 'profile';

const TAB_TITLES: Record<StudentTab, string> = {
  overview: 'Student Dashboard',
  apply: 'Apply for Gate Pass',
  requests: 'My Gate Pass Requests',
  'digital-pass': 'My Digital Pass',
  notifications: 'Notifications',
  profile: 'Student Profile',
};

const LEAVE_REASONS: LeaveReasonOption[] = [
  'Going Home',
  'Personal Work',
  'Medical',
  'Family Emergency',
  'Other',
];

export default function StudentDashboard() {
  const {currentUser, requests, notifications, submitRequest} = useGatePass();
  const [activeTab, setActiveTab] = useState<StudentTab>('overview');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedPassModal, setSelectedPassModal] = useState<GatePassRequest | null>(null);
  const [selectedDetailModal, setSelectedDetailModal] = useState<GatePassRequest | null>(null);

  // Application Form State
  const [studentName, setStudentName] = useState(currentUser?.name ?? '');
  const [rollNumber, setRollNumber] = useState(currentUser?.rollNumber ?? '');
  const [department, setDepartment] = useState(currentUser?.department ?? '');
  const [yearOfStudy, setYearOfStudy] = useState(currentUser?.yearOfStudy ?? '');
  const [reasonCategory, setReasonCategory] = useState<LeaveReasonOption>('Going Home');
  const [customReason, setCustomReason] = useState('');
  const [dateOfLeaving, setDateOfLeaving] = useState(
    () => new Date().toISOString().split('T')[0],
  );
  const [departureTime, setDepartureTime] = useState('16:00');
  const [parentContact, setParentContact] = useState(currentUser?.parentContact ?? '');
  const [formError, setFormError] = useState<string | null>(null);
  const [lastSubmitted, setLastSubmitted] = useState<GatePassRequest | null>(null);

  if (!currentUser) return null;

  const myRequests = useMemo(
    () => requests.filter((r) => r.studentId === currentUser.id),
    [requests, currentUser.id],
  );

  const stats = useMemo(
    () => ({
      total: myRequests.length,
      pending: myRequests.filter((r) => r.status === PassStatus.PENDING).length,
      approved: myRequests.filter(
        (r) => r.status === PassStatus.APPROVED || r.status === PassStatus.EXITED,
      ).length,
      rejected: myRequests.filter((r) => r.status === PassStatus.REJECTED).length,
    }),
    [myRequests],
  );

  const unreadNotifications = notifications.filter(
    (n) =>
      !n.read &&
      (n.targetRole === currentUser.role || n.targetRole === 'parent_demo') &&
      (!n.targetUserId || n.targetUserId === currentUser.id),
  ).length;

  const approvedPasses = useMemo(
    () =>
      myRequests.filter(
        (r) => r.status === PassStatus.APPROVED || r.status === PassStatus.EXITED,
      ),
    [myRequests],
  );

  const filteredRequests = useMemo(() => {
    return myRequests.filter((r) => {
      const matchesStatus = statusFilter === 'ALL' || r.status === statusFilter;
      const q = searchTerm.trim().toLowerCase();
      const matchesQuery =
        !q ||
        r.id.toLowerCase().includes(q) ||
        (r.passId && r.passId.toLowerCase().includes(q)) ||
        r.reasonDisplay.toLowerCase().includes(q);
      return matchesStatus && matchesQuery;
    });
  }, [myRequests, statusFilter, searchTerm]);

  const sidebarItems: SidebarItem[] = [
    {id: 'overview', label: 'Dashboard', icon: LayoutDashboard},
    {id: 'apply', label: 'Apply for Gate Pass', icon: FilePlus2},
    {id: 'requests', label: 'My Requests', icon: ClipboardList, badgeCount: stats.pending},
    {id: 'digital-pass', label: 'My Digital Pass', icon: QrCode},
    {
      id: 'notifications',
      label: 'Notifications',
      icon: Bell,
      badgeCount: unreadNotifications,
    },
    {id: 'profile', label: 'Profile', icon: User},
  ];

  const handleApplicationSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (
      !studentName.trim() ||
      !rollNumber.trim() ||
      !department.trim() ||
      !yearOfStudy.trim() ||
      !dateOfLeaving ||
      !departureTime ||
      !parentContact.trim()
    ) {
      setFormError('Please fill in all required fields before submitting your gate pass request.');
      return;
    }

    if (reasonCategory === 'Other' && !customReason.trim()) {
      setFormError('Please specify your reason for leaving when "Other" is selected.');
      return;
    }

    const phoneDigits = parentContact.replace(/\D/g, '');
    if (phoneDigits.length < 10) {
      setFormError('Please enter a valid 10-digit parent contact number.');
      return;
    }

    try {
      const created = await submitRequest({
        studentName,
        rollNumber,
        department,
        yearOfStudy,
        reasonCategory,
        customReason,
        dateOfLeaving,
        departureTime,
        parentContact,
      });

      setLastSubmitted(created);
      setCustomReason('');
      toast.success(`Gate pass request ${created.id} submitted for faculty review.`);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to submit gate pass request.');
    }
  };

  return (
    <DashboardLayout
      roleLabel="Student Portal"
      items={sidebarItems}
      activeTab={activeTab}
      onSelectTab={(id) => {
        setLastSubmitted(null);
        setActiveTab(id as StudentTab);
      }}
      pageTitle={TAB_TITLES[activeTab]}
      notificationsTabId="notifications"
    >
      {/* OVERVIEW TAB */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          {/* Welcome Banner + Profile Summary */}
          <div className="flex flex-col justify-between gap-5 rounded-xl bg-[#142440] p-6 text-white sm:flex-row sm:items-center sm:p-7">
            <div className="flex items-center gap-4">
              <img
                src={currentUser.avatarUrl}
                alt={currentUser.name}
                referrerPolicy="no-referrer"
                className="h-14 w-14 rounded-full border-2 border-[#FFD21F] object-cover shrink-0"
              />
              <div>
                <h2 className="font-display text-xl font-bold sm:text-2xl">
                  Welcome back, {currentUser.name}
                </h2>
                <p className="mt-1 text-sm text-slate-300">
                  {currentUser.rollNumber} · {currentUser.department} · {currentUser.yearOfStudy}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setLastSubmitted(null);
                setActiveTab('apply');
              }}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#FFD21F] px-5 py-3 text-sm font-bold text-[#142440] shadow-sm transition-colors hover:bg-[#f2c40d] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FilePlus2 className="h-4 w-4" />
              Apply for Gate Pass
            </button>
          </div>

          {/* 4 KPI Cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Total Gate Pass Requests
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
                  Pending Requests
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

          {/* Recent Requests Table */}
          <div className="rounded-xl border border-slate-200 bg-white">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-6 py-4">
              <div>
                <h3 className="font-display text-base font-bold text-[#142440]">
                  Recent Gate Pass Requests
                </h3>
                <p className="text-xs text-slate-500">
                  Track real-time approval status and open approved digital passes.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab('requests')}
                className="text-xs font-semibold text-[#142440] hover:underline cursor-pointer"
              >
                View All Requests
              </button>
            </div>

            {myRequests.length === 0 ? (
              <div className="p-10 text-center">
                <p className="font-display text-base font-semibold text-[#142440]">
                  No gate pass requests yet
                </p>
                <p className="mt-1 text-sm text-slate-500">
                  Submit your first digital gate pass application in seconds.
                </p>
                <button
                  type="button"
                  onClick={() => setActiveTab('apply')}
                  className="mt-4 rounded-lg bg-[#FFD21F] px-5 py-2.5 text-xs font-bold text-[#142440] cursor-pointer"
                >
                  Apply for Gate Pass
                </button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-200 bg-[#F3F4F6]/70 text-xs font-semibold uppercase tracking-wider text-slate-600">
                    <tr>
                      <th className="px-6 py-3">Request ID</th>
                      <th className="px-6 py-3">Reason</th>
                      <th className="px-6 py-3">Date</th>
                      <th className="px-6 py-3">Departure Time</th>
                      <th className="px-6 py-3">Status</th>
                      <th className="px-6 py-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {myRequests.slice(0, 6).map((req) => (
                      <tr key={req.id} className="hover:bg-slate-50/70">
                        <td className="px-6 py-3.5 font-mono text-xs font-semibold text-[#142440] tabular-nums whitespace-nowrap">
                          {req.id}
                        </td>
                        <td className="px-6 py-3.5 text-[#263247]">{req.reasonDisplay}</td>
                        <td className="px-6 py-3.5 font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                          {req.dateOfLeaving}
                        </td>
                        <td className="px-6 py-3.5 font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                          {req.departureTime}
                        </td>
                        <td className="px-6 py-3.5">
                          <StatusBadge status={req.status} />
                        </td>
                        <td className="px-6 py-3.5 text-right whitespace-nowrap">
                          {req.status === PassStatus.APPROVED || req.status === PassStatus.EXITED ? (
                            <button
                              type="button"
                              onClick={() => setSelectedPassModal(req)}
                              className="rounded-md bg-[#142440] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#1B2D4A] cursor-pointer"
                            >
                              View Pass
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setSelectedDetailModal(req)}
                              className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-[#263247] hover:bg-slate-50 cursor-pointer"
                            >
                              Details
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* APPLY FOR GATE PASS TAB */}
      {activeTab === 'apply' && (
        <div className="mx-auto max-w-3xl">
          {lastSubmitted ? (
            <div className="rounded-xl border border-emerald-200 bg-white p-8 text-center shadow-xs">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                <CheckCircle2 className="h-8 w-8" />
              </div>
              <h2 className="mt-4 font-display text-2xl font-bold text-[#142440]">
                Gate Pass Request Submitted
              </h2>
              <p className="mt-2 text-sm text-slate-600">
                Your request has been saved with status <strong>Pending</strong> and routed to your
                faculty advisor for approval.
              </p>
              <div className="mx-auto mt-5 max-w-sm rounded-lg border border-slate-200 bg-[#F3F4F6] p-4 text-left text-xs space-y-1.5">
                <p>
                  <strong>Request ID:</strong>{' '}
                  <span className="font-mono font-semibold text-[#142440]">{lastSubmitted.id}</span>
                </p>
                <p>
                  <strong>Reason:</strong> {lastSubmitted.reasonDisplay}
                </p>
                <p>
                  <strong>Departure:</strong> {lastSubmitted.dateOfLeaving} at{' '}
                  {lastSubmitted.departureTime}
                </p>
              </div>
              <div className="mt-6 flex flex-wrap justify-center gap-3">
                <button
                  type="button"
                  onClick={() => setActiveTab('requests')}
                  className="rounded-lg bg-[#142440] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#1B2D4A] cursor-pointer"
                >
                  View My Requests
                </button>
                <button
                  type="button"
                  onClick={() => setLastSubmitted(null)}
                  className="rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-xs font-semibold text-[#263247] hover:bg-slate-50 cursor-pointer"
                >
                  Submit Another Request
                </button>
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
              <div className="border-b border-slate-100 pb-4">
                <h2 className="font-display text-xl font-bold text-[#142440]">
                  New Gate Pass Application
                </h2>
                <p className="mt-1 text-sm text-slate-600">
                  Complete the details below to request permission to leave campus.
                </p>
              </div>

              <form onSubmit={handleApplicationSubmit} className="mt-6 space-y-5">
                {formError && (
                  <div
                    role="alert"
                    className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
                  >
                    {formError}
                  </div>
                )}

                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="stu-name"
                      className="block text-xs font-semibold uppercase tracking-wider text-[#263247]"
                    >
                      Student Name <span className="text-rose-600">*</span>
                    </label>
                    <input
                      id="stu-name"
                      type="text"
                      required
                      value={studentName}
                      onChange={(e) => setStudentName(e.target.value)}
                      className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-[#142440] focus:border-[#142440] focus:outline-none focus:ring-2 focus:ring-[#142440]/15"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="stu-roll"
                      className="block text-xs font-semibold uppercase tracking-wider text-[#263247]"
                    >
                      Roll Number <span className="text-rose-600">*</span>
                    </label>
                    <input
                      id="stu-roll"
                      type="text"
                      required
                      value={rollNumber}
                      onChange={(e) => setRollNumber(e.target.value)}
                      className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 font-mono text-sm text-[#142440] focus:border-[#142440] focus:outline-none focus:ring-2 focus:ring-[#142440]/15"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="stu-dept"
                      className="block text-xs font-semibold uppercase tracking-wider text-[#263247]"
                    >
                      Department <span className="text-rose-600">*</span>
                    </label>
                    <input
                      id="stu-dept"
                      type="text"
                      required
                      value={department}
                      onChange={(e) => setDepartment(e.target.value)}
                      className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-[#142440] focus:border-[#142440] focus:outline-none focus:ring-2 focus:ring-[#142440]/15"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="stu-year"
                      className="block text-xs font-semibold uppercase tracking-wider text-[#263247]"
                    >
                      Year of Study <span className="text-rose-600">*</span>
                    </label>
                    <select
                      id="stu-year"
                      required
                      value={yearOfStudy}
                      onChange={(e) => setYearOfStudy(e.target.value)}
                      className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#142440] focus:border-[#142440] focus:outline-none focus:ring-2 focus:ring-[#142440]/15"
                    >
                      <option value="1st Year">1st Year</option>
                      <option value="2nd Year">2nd Year</option>
                      <option value="3rd Year">3rd Year</option>
                      <option value="4th Year">4th Year</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="leave-reason"
                    className="block text-xs font-semibold uppercase tracking-wider text-[#263247]"
                  >
                    Reason for Leaving <span className="text-rose-600">*</span>
                  </label>
                  <select
                    id="leave-reason"
                    value={reasonCategory}
                    onChange={(e) => setReasonCategory(e.target.value as LeaveReasonOption)}
                    className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#142440] focus:border-[#142440] focus:outline-none focus:ring-2 focus:ring-[#142440]/15"
                  >
                    {LEAVE_REASONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>

                {reasonCategory === 'Other' && (
                  <div>
                    <label
                      htmlFor="custom-reason"
                      className="block text-xs font-semibold uppercase tracking-wider text-[#263247]"
                    >
                      Specify Reason <span className="text-rose-600">*</span>
                    </label>
                    <input
                      id="custom-reason"
                      type="text"
                      required
                      value={customReason}
                      onChange={(e) => setCustomReason(e.target.value)}
                      placeholder="Briefly describe your reason for leaving campus"
                      className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-[#142440] focus:border-[#142440] focus:outline-none focus:ring-2 focus:ring-[#142440]/15"
                    />
                  </div>
                )}

                <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
                  <div>
                    <label
                      htmlFor="leave-date"
                      className="block text-xs font-semibold uppercase tracking-wider text-[#263247]"
                    >
                      Date of Leaving <span className="text-rose-600">*</span>
                    </label>
                    <input
                      id="leave-date"
                      type="date"
                      required
                      value={dateOfLeaving}
                      onChange={(e) => setDateOfLeaving(e.target.value)}
                      className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 font-mono text-sm text-[#142440] focus:border-[#142440] focus:outline-none focus:ring-2 focus:ring-[#142440]/15"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="leave-time"
                      className="block text-xs font-semibold uppercase tracking-wider text-[#263247]"
                    >
                      Expected Departure Time <span className="text-rose-600">*</span>
                    </label>
                    <input
                      id="leave-time"
                      type="time"
                      required
                      value={departureTime}
                      onChange={(e) => setDepartureTime(e.target.value)}
                      className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 font-mono text-sm text-[#142440] focus:border-[#142440] focus:outline-none focus:ring-2 focus:ring-[#142440]/15"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="parent-phone"
                      className="block text-xs font-semibold uppercase tracking-wider text-[#263247]"
                    >
                      Parent Contact Number <span className="text-rose-600">*</span>
                    </label>
                    <input
                      id="parent-phone"
                      type="tel"
                      required
                      value={parentContact}
                      onChange={(e) => setParentContact(e.target.value)}
                      placeholder="+91 98765 43210"
                      className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 font-mono text-sm text-[#142440] focus:border-[#142440] focus:outline-none focus:ring-2 focus:ring-[#142440]/15"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-end gap-3 border-t border-slate-100 pt-5">
                  <button
                    type="button"
                    onClick={() => setActiveTab('overview')}
                    className="rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-[#263247] hover:bg-slate-50 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="rounded-lg bg-[#FFD21F] px-6 py-2.5 text-sm font-bold text-[#142440] shadow-xs transition-colors hover:bg-[#f2c40d] cursor-pointer"
                  >
                    Submit Request
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      )}

      {/* MY REQUESTS TAB */}
      {activeTab === 'requests' && (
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
                placeholder="Search ID or reason..."
                className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-xs text-[#142440] focus:border-[#142440] focus:outline-none"
              />
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
            {filteredRequests.length === 0 ? (
              <div className="p-12 text-center">
                <p className="font-display text-base font-semibold text-[#142440]">
                  No matching gate pass requests
                </p>
                <p className="mt-1 text-sm text-slate-500">
                  Adjust your filter or submit a new request.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-200 bg-[#F3F4F6]/70 text-xs font-semibold uppercase tracking-wider text-slate-600">
                    <tr>
                      <th className="px-6 py-3">Request ID</th>
                      <th className="px-6 py-3">Pass ID</th>
                      <th className="px-6 py-3">Reason</th>
                      <th className="px-6 py-3">Date</th>
                      <th className="px-6 py-3">Departure</th>
                      <th className="px-6 py-3">Status</th>
                      <th className="px-6 py-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredRequests.map((req) => (
                      <tr key={req.id} className="hover:bg-slate-50/70">
                        <td className="px-6 py-3.5 font-mono text-xs font-semibold text-[#142440] tabular-nums">
                          {req.id}
                        </td>
                        <td className="px-6 py-3.5 font-mono text-xs text-slate-600 tabular-nums">
                          {req.passId ?? '—'}
                        </td>
                        <td className="px-6 py-3.5 text-[#263247]">{req.reasonDisplay}</td>
                        <td className="px-6 py-3.5 font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                          {req.dateOfLeaving}
                        </td>
                        <td className="px-6 py-3.5 font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                          {req.departureTime}
                        </td>
                        <td className="px-6 py-3.5">
                          <StatusBadge status={req.status} />
                        </td>
                        <td className="px-6 py-3.5 text-right whitespace-nowrap">
                          {req.status === PassStatus.APPROVED || req.status === PassStatus.EXITED ? (
                            <button
                              type="button"
                              onClick={() => setSelectedPassModal(req)}
                              className="rounded-md bg-[#142440] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#1B2D4A] cursor-pointer"
                            >
                              View Pass
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setSelectedDetailModal(req)}
                              className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-[#263247] hover:bg-slate-50 cursor-pointer"
                            >
                              Details
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* MY DIGITAL PASS TAB */}
      {activeTab === 'digital-pass' && (
        <div className="space-y-6">
          <div className="no-print flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-5 py-4">
            <div>
              <h2 className="font-display text-base font-bold text-[#142440]">
                Approved Digital Gate Passes ({approvedPasses.length})
              </h2>
              <p className="text-xs text-slate-500">
                Present any active QR pass at the campus gate for security verification.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveTab('overview')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-[#142440] transition-colors hover:bg-slate-50 cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Close &amp; Return
            </button>
          </div>

          {approvedPasses.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-white p-12 text-center">
              <QrCode className="mx-auto h-10 w-10 text-slate-300" />
              <p className="mt-3 font-display text-base font-semibold text-[#142440]">
                No Digital Gate Passes Yet
              </p>
              <p className="mt-1 text-sm text-slate-500">
                Digital QR gate passes are automatically generated once faculty approves your
                request.
              </p>
              <button
                type="button"
                onClick={() => setActiveTab('apply')}
                className="mt-4 rounded-lg bg-[#FFD21F] px-5 py-2.5 text-xs font-bold text-[#142440] cursor-pointer"
              >
                Apply for Gate Pass
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
              {approvedPasses.map((passReq) => (
                <DigitalPassCard
                  key={passReq.id}
                  request={passReq}
                  onViewFull={() => setSelectedPassModal(passReq)}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {/* NOTIFICATIONS TAB */}
      {activeTab === 'notifications' && <NotificationsPanel />}

      {/* PROFILE TAB */}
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
              <p className="text-sm text-slate-600">{currentUser.email}</p>
            </div>
          </div>
          <dl className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 text-sm">
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Roll Number
              </dt>
              <dd className="mt-1 font-mono font-semibold text-[#142440]">
                {currentUser.rollNumber}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Year of Study
              </dt>
              <dd className="mt-1 font-medium text-[#263247]">{currentUser.yearOfStudy}</dd>
            </div>
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Department
              </dt>
              <dd className="mt-1 font-medium text-[#263247]">{currentUser.department}</dd>
            </div>
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Hostel / Residence
              </dt>
              <dd className="mt-1 font-medium text-[#263247]">{currentUser.hostelBlock}</dd>
            </div>
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Parent / Guardian
              </dt>
              <dd className="mt-1 font-medium text-[#263247]">{currentUser.parentName}</dd>
            </div>
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Parent Contact
              </dt>
              <dd className="mt-1 font-mono font-semibold text-[#142440]">
                {currentUser.parentContact}
              </dd>
            </div>
          </dl>
        </div>
      )}

      {/* DIGITAL PASS FULL VIEW MODAL */}
      {selectedPassModal && (
        <div
          onClick={() => setSelectedPassModal(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 overflow-y-auto"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-2xl space-y-3"
          >
            <div className="no-print flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedPassModal(null)}
                aria-label="Close pass modal"
                className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3.5 py-2 text-xs font-semibold text-[#142440] shadow-md hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-4 w-4" />
                Close
              </button>
            </div>
            <DigitalPassCard
              request={selectedPassModal}
              onClose={() => setSelectedPassModal(null)}
            />
          </div>
        </div>
      )}

      {/* REQUEST DETAILS MODAL (FOR PENDING/REJECTED) */}
      {selectedDetailModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-lg rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between border-b border-slate-100 pb-4">
              <div>
                <p className="font-mono text-xs font-semibold text-slate-500">
                  {selectedDetailModal.id}
                </p>
                <h3 className="mt-0.5 font-display text-lg font-bold text-[#142440]">
                  Request Details
                </h3>
              </div>
              <StatusBadge status={selectedDetailModal.status} />
            </div>
            <dl className="mt-4 space-y-3 text-sm">
              <div>
                <dt className="text-xs font-semibold uppercase text-slate-500">Reason</dt>
                <dd className="mt-0.5 text-[#142440]">{selectedDetailModal.reasonDisplay}</dd>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <dt className="text-xs font-semibold uppercase text-slate-500">
                    Departure Date
                  </dt>
                  <dd className="mt-0.5 font-mono">{selectedDetailModal.dateOfLeaving}</dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold uppercase text-slate-500">
                    Departure Time
                  </dt>
                  <dd className="mt-0.5 font-mono">{selectedDetailModal.departureTime}</dd>
                </div>
              </div>
              {selectedDetailModal.facultyRemarks && (
                <div className="rounded-lg border border-slate-200 bg-[#F3F4F6] p-3">
                  <dt className="text-xs font-semibold uppercase text-slate-500">
                    Faculty Remarks
                  </dt>
                  <dd className="mt-1 text-sm text-[#142440]">
                    {selectedDetailModal.facultyRemarks}
                  </dd>
                </div>
              )}
            </dl>
            <div className="mt-6 flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedDetailModal(null)}
                className="rounded-lg bg-[#142440] px-4 py-2 text-xs font-semibold text-white cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
