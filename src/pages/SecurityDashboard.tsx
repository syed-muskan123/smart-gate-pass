import {Html5Qrcode} from 'html5-qrcode';
import {
  AlertTriangle,
  Camera,
  CameraOff,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  FileCheck2,
  History,
  LayoutDashboard,
  LogOut,
  QrCode,
  Search,
  ShieldCheck,
  Upload,
  XCircle,
} from 'lucide-react';
import {ChangeEvent, FormEvent, useEffect, useMemo, useRef, useState} from 'react';
import {toast} from 'sonner';
import {DashboardLayout, SidebarItem} from '../components/Layout/DashboardLayout';
import {StatusBadge} from '../components/StatusBadge';
import {buildQrPayload, useGatePass} from '../context/GatePassContext';
import {PassStatus, VerificationOutcome, VerificationResult} from '../types/gatePass';

type SecurityTab = 'overview' | 'verify' | 'exit-records';

const TAB_TITLES: Record<SecurityTab, string> = {
  overview: 'Security Gate Overview',
  verify: 'Verify Gate Pass',
  'exit-records': 'Campus Exit Records',
};

const OUTCOME_STYLE: Record<
  VerificationOutcome,
  {
    label: string;
    containerClass: string;
    icon: typeof CheckCircle2;
    iconClass: string;
  }
> = {
  VALID: {
    label: 'Valid Pass',
    containerClass: 'border-emerald-300 bg-emerald-50 text-emerald-900',
    icon: CheckCircle2,
    iconClass: 'text-emerald-600',
  },
  PENDING: {
    label: 'Pending Approval',
    containerClass: 'border-amber-300 bg-amber-50 text-amber-900',
    icon: Clock,
    iconClass: 'text-amber-600',
  },
  REJECTED: {
    label: 'Rejected Pass',
    containerClass: 'border-rose-300 bg-rose-50 text-rose-900',
    icon: XCircle,
    iconClass: 'text-rose-600',
  },
  EXPIRED: {
    label: 'Expired Pass',
    containerClass: 'border-orange-300 bg-orange-50 text-orange-900',
    icon: AlertTriangle,
    iconClass: 'text-orange-600',
  },
  ALREADY_EXITED: {
    label: 'Already Exited',
    containerClass: 'border-sky-300 bg-sky-50 text-sky-900',
    icon: LogOut,
    iconClass: 'text-sky-600',
  },
  NOT_FOUND: {
    label: 'Invalid / Not Found',
    containerClass: 'border-rose-300 bg-rose-50 text-rose-900',
    icon: XCircle,
    iconClass: 'text-rose-600',
  },
};

export default function SecurityDashboard() {
  const {currentUser, requests, verifyPass, confirmExit} = useGatePass();
  const [activeTab, setActiveTab] = useState<SecurityTab>('overview');
  const [verifyMode, setVerifyMode] = useState<'manual' | 'scan'>('scan');
  const [manualInput, setManualInput] = useState('');
  const [verificationResult, setVerificationResult] = useState<VerificationResult | null>(null);
  const [exitSearch, setExitSearch] = useState('');

  // QR Camera Scanner state
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const today = new Date().toISOString().split('T')[0];

  const stopCamera = async () => {
    if (scannerRef.current) {
      try {
        if (scannerRef.current.isScanning) {
          await scannerRef.current.stop();
        }
        scannerRef.current.clear();
      } catch {
        // Ignore cleanup errors
      }
      scannerRef.current = null;
    }
    setCameraActive(false);
  };

  useEffect(() => {
    if (activeTab !== 'verify' || verifyMode !== 'scan') {
      void stopCamera();
    }
    return () => {
      void stopCamera();
    };
  }, [activeTab, verifyMode]);

  if (!currentUser) return null;

  const approvedPasses = useMemo(
    () =>
      requests.filter(
        (r) => r.status === PassStatus.APPROVED || r.status === PassStatus.EXITED,
      ),
    [requests],
  );

  const pendingExitPasses = useMemo(
    () =>
      requests.filter(
        (r) => r.status === PassStatus.APPROVED && r.dateOfLeaving >= today,
      ),
    [requests, today],
  );

  const exitedRecords = useMemo(
    () => requests.filter((r) => r.status === PassStatus.EXITED),
    [requests],
  );

  const exitedTodayCount = useMemo(
    () =>
      exitedRecords.filter((r) => r.exitedAt && r.exitedAt.startsWith(today)).length,
    [exitedRecords, today],
  );

  const filteredExits = useMemo(() => {
    const q = exitSearch.trim().toLowerCase();
    return exitedRecords.filter(
      (r) =>
        !q ||
        r.studentName.toLowerCase().includes(q) ||
        r.rollNumber.toLowerCase().includes(q) ||
        (r.passId && r.passId.toLowerCase().includes(q)),
    );
  }, [exitedRecords, exitSearch]);

  const sidebarItems: SidebarItem[] = [
    {id: 'overview', label: 'Dashboard', icon: LayoutDashboard},
    {
      id: 'verify',
      label: 'Verify Gate Pass',
      icon: QrCode,
      badgeCount: pendingExitPasses.length,
    },
    {id: 'exit-records', label: 'Exit Records', icon: History},
  ];

  const runVerification = (code: string) => {
    const result = verifyPass(code);
    setVerificationResult(result);
    if (result.outcome === 'VALID') {
      toast.success(`Valid Gate Pass: ${result.request?.studentName}`);
    } else if (result.outcome === 'ALREADY_EXITED') {
      toast.warning('This gate pass has already been used for campus exit.');
    } else {
      toast.error(OUTCOME_STYLE[result.outcome].label);
    }
  };

  const handleManualSubmit = (e: FormEvent) => {
    e.preventDefault();
    runVerification(manualInput);
  };

  const handleStartCamera = async () => {
    setCameraError(null);
    try {
      await stopCamera();
      const html5Qr = new Html5Qrcode('qr-reader-viewport');
      scannerRef.current = html5Qr;
      setCameraActive(true);
      await html5Qr.start(
        {facingMode: 'environment'},
        {fps: 10, qrbox: {width: 220, height: 220}},
        (decodedText) => {
          setManualInput(decodedText);
          runVerification(decodedText);
          void stopCamera();
        },
        () => {
          // Per-frame scan misses are normal
        },
      );
    } catch {
      setCameraActive(false);
      setCameraError(
        'Camera access unavailable or denied. You can upload a downloaded Pass QR image or use Manual Pass ID entry below.',
      );
    }
  };

  const handleUploadQrImage = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setCameraError(null);

    try {
      const scanner = new Html5Qrcode('qr-file-temp');
      const decoded = await scanner.scanFile(file, false);
      scanner.clear();
      setManualInput(decoded);
      runVerification(decoded);
    } catch {
      toast.error('Could not detect a valid Smart Gate Pass QR code in that image.');
    } finally {
      e.target.value = '';
    }
  };

  const handleConfirmExit = async () => {
    if (!verificationResult?.request?.passId) return;
    try {
      const res = await confirmExit(verificationResult.request.passId);
      if (res.ok && res.request) {
        toast.success(res.message);
        setVerificationResult({
          outcome: 'ALREADY_EXITED',
          request: res.request,
          message: 'Exit confirmed and logged. This pass can no longer be reused.',
          checkedAt: new Date().toISOString(),
        });
      } else {
        toast.error(res.message);
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to confirm campus exit.');
    }
  };

  return (
    <DashboardLayout
      roleLabel="Security Staff"
      items={sidebarItems}
      activeTab={activeTab}
      onSelectTab={(id) => setActiveTab(id as SecurityTab)}
      pageTitle={TAB_TITLES[activeTab]}
    >
      {/* Hidden mount node for image file QR decoding */}
      <div id="qr-file-temp" className="hidden" />

      {/* OVERVIEW TAB */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          {/* 4 KPI Cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Total Approved Passes
                </p>
                <FileCheck2 className="h-4 w-4 text-[#142440]" />
              </div>
              <p className="mt-3 font-display text-3xl font-bold text-[#142440] tabular-nums">
                {approvedPasses.length}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Passes Verified Today
                </p>
                <ShieldCheck className="h-4 w-4 text-emerald-600" />
              </div>
              <p className="mt-3 font-display text-3xl font-bold text-emerald-700 tabular-nums">
                {exitedTodayCount}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Students Exited Today
                </p>
                <LogOut className="h-4 w-4 text-sky-600" />
              </div>
              <p className="mt-3 font-display text-3xl font-bold text-sky-700 tabular-nums">
                {exitedTodayCount}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Pending Exit Verification
                </p>
                <Clock className="h-4 w-4 text-amber-600" />
              </div>
              <p className="mt-3 font-display text-3xl font-bold text-amber-700 tabular-nums">
                {pendingExitPasses.length}
              </p>
            </div>
          </div>

          {/* Quick CTA Banner */}
          <div className="flex flex-col justify-between gap-4 rounded-xl bg-[#142440] p-6 text-white sm:flex-row sm:items-center">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#FFD21F]">
                {currentUser.gatePost}
              </p>
              <h2 className="mt-1 font-display text-xl font-bold">
                Ready to Verify Student Gate Passes
              </h2>
              <p className="mt-1 text-sm text-slate-300">
                Scan a student&apos;s QR code or enter their Gate Pass ID to authorize exit.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveTab('verify')}
              className="inline-flex items-center gap-2 rounded-lg bg-[#FFD21F] px-6 py-3 text-sm font-bold text-[#142440] shadow-sm transition-colors hover:bg-[#f2c40d] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <QrCode className="h-4 w-4" />
              Open Gate Scanner
            </button>
          </div>

          {/* Active Approved Passes Awaiting Gate Exit */}
          <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
            <div className="border-b border-slate-200 px-6 py-4">
              <h3 className="font-display text-base font-bold text-[#142440]">
                Approved Passes Pending Exit Verification
              </h3>
              <p className="text-xs text-slate-500">
                Students approved by faculty who have not yet exited campus.
              </p>
            </div>
            {pendingExitPasses.length === 0 ? (
              <div className="p-10 text-center text-sm text-slate-500">
                No active approved passes awaiting exit right now.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-200 bg-[#F3F4F6]/70 text-xs font-semibold uppercase tracking-wider text-slate-600">
                    <tr>
                      <th className="px-6 py-3">Pass ID</th>
                      <th className="px-6 py-3">Student</th>
                      <th className="px-6 py-3">Department</th>
                      <th className="px-6 py-3">Scheduled Departure</th>
                      <th className="px-6 py-3">Status</th>
                      <th className="px-6 py-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {pendingExitPasses.map((pass) => (
                      <tr key={pass.id} className="hover:bg-slate-50/70">
                        <td className="px-6 py-3.5 font-mono text-xs font-bold text-[#142440] tabular-nums">
                          {pass.passId}
                        </td>
                        <td className="px-6 py-3.5">
                          <p className="font-semibold text-[#142440]">{pass.studentName}</p>
                          <p className="font-mono text-xs text-slate-500">{pass.rollNumber}</p>
                        </td>
                        <td className="px-6 py-3.5 text-xs text-slate-600">{pass.department}</td>
                        <td className="px-6 py-3.5 font-mono text-xs text-slate-600 tabular-nums">
                          {pass.dateOfLeaving} · {pass.departureTime}
                        </td>
                        <td className="px-6 py-3.5">
                          <StatusBadge status={pass.status} />
                        </td>
                        <td className="px-6 py-3.5 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => {
                              setActiveTab('verify');
                              setVerifyMode('manual');
                              setManualInput(pass.passId ?? '');
                              runVerification(pass.passId ?? '');
                            }}
                            className="rounded-md bg-[#142440] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#1B2D4A] cursor-pointer"
                          >
                            Verify &amp; Exit
                          </button>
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

      {/* VERIFY GATE PASS TAB */}
      {activeTab === 'verify' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left: Scan QR or Manual Entry */}
          <div className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-6 space-y-5">
            <div>
              <h2 className="font-display text-lg font-bold text-[#142440]">
                Verify Student Gate Pass
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Choose QR code scanning or manual Gate Pass ID lookup.
              </p>
            </div>

            {/* Mode Switcher */}
            <div className="grid grid-cols-2 gap-1.5 rounded-lg bg-[#F3F4F6] p-1">
              <button
                type="button"
                onClick={() => setVerifyMode('scan')}
                className={`flex items-center justify-center gap-2 rounded-md py-2 text-xs font-semibold transition-colors cursor-pointer ${
                  verifyMode === 'scan'
                    ? 'bg-[#142440] text-white'
                    : 'text-[#263247] hover:bg-white'
                }`}
              >
                <Camera className="h-4 w-4" />
                Scan QR Code
              </button>
              <button
                type="button"
                onClick={() => setVerifyMode('manual')}
                className={`flex items-center justify-center gap-2 rounded-md py-2 text-xs font-semibold transition-colors cursor-pointer ${
                  verifyMode === 'manual'
                    ? 'bg-[#142440] text-white'
                    : 'text-[#263247] hover:bg-white'
                }`}
              >
                <ClipboardCheck className="h-4 w-4" />
                Enter Gate Pass ID Manually
              </button>
            </div>

            {verifyMode === 'scan' ? (
              <div className="space-y-4">
                <div className="overflow-hidden rounded-xl border border-slate-200 bg-[#142440]/5 p-3">
                  <div
                    id="qr-reader-viewport"
                    className={`mx-auto w-full max-w-sm overflow-hidden rounded-lg bg-[#142440] ${
                      cameraActive ? 'min-h-[240px]' : 'hidden'
                    }`}
                  />
                  {!cameraActive && (
                    <div className="flex min-h-[200px] flex-col items-center justify-center rounded-lg border border-dashed border-slate-300 bg-white p-6 text-center">
                      <QrCode className="h-10 w-10 text-[#142440]" />
                      <p className="mt-3 text-sm font-semibold text-[#142440]">
                        QR Scanner Ready
                      </p>
                      <p className="mt-1 max-w-xs text-xs text-slate-500">
                        Use your device camera or upload a downloaded digital pass PNG to verify.
                      </p>
                    </div>
                  )}
                </div>

                {cameraError && (
                  <div className="rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-800">
                    {cameraError}
                  </div>
                )}

                <div className="flex flex-wrap gap-2.5">
                  {!cameraActive ? (
                    <button
                      type="button"
                      onClick={() => void handleStartCamera()}
                      className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-[#FFD21F] px-4 py-2.5 text-xs font-bold text-[#142440] hover:bg-[#f2c40d] cursor-pointer"
                    >
                      <Camera className="h-4 w-4" />
                      Start Camera Scanner
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => void stopCamera()}
                      className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-rose-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-rose-700 cursor-pointer"
                    >
                      <CameraOff className="h-4 w-4" />
                      Stop Camera
                    </button>
                  )}

                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={(e) => void handleUploadQrImage(e)}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold text-[#142440] hover:bg-slate-50 cursor-pointer"
                  >
                    <Upload className="h-4 w-4" />
                    Scan Pass Image
                  </button>
                </div>

                {/* Hackathon Judge Instant QR Scan Simulator */}
                <div className="border-t border-slate-100 pt-4">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    Simulate QR Scan (For Camera-Free Demo)
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {pendingExitPasses.slice(0, 3).map((pass) => (
                      <button
                        key={pass.id}
                        type="button"
                        onClick={() => {
                          const token = buildQrPayload(pass);
                          setManualInput(token);
                          runVerification(token);
                        }}
                        className="rounded-md border border-slate-300 bg-[#F3F4F6] px-2.5 py-1.5 font-mono text-[11px] font-semibold text-[#142440] hover:border-[#142440] cursor-pointer"
                      >
                        Scan {pass.passId} ({pass.studentName.split(' ')[0]})
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <form onSubmit={handleManualSubmit} className="space-y-4">
                <div>
                  <label
                    htmlFor="manual-pass-id"
                    className="block text-xs font-semibold uppercase tracking-wider text-[#263247]"
                  >
                    Gate Pass ID or Request ID
                  </label>
                  <div className="mt-1.5 flex gap-2">
                    <input
                      id="manual-pass-id"
                      type="text"
                      value={manualInput}
                      onChange={(e) => setManualInput(e.target.value)}
                      placeholder="e.g. GP-2026-8841"
                      className="flex-1 rounded-lg border border-slate-300 px-3.5 py-2.5 font-mono text-sm text-[#142440] focus:border-[#142440] focus:outline-none focus:ring-2 focus:ring-[#142440]/15"
                    />
                    <button
                      type="submit"
                      className="rounded-lg bg-[#FFD21F] px-5 py-2.5 text-xs font-bold text-[#142440] hover:bg-[#f2c40d] whitespace-nowrap cursor-pointer"
                    >
                      Verify Pass
                    </button>
                  </div>
                </div>

                {/* Quick Test Presets */}
                <div className="border-t border-slate-100 pt-4">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    Test Verification States Quickly
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {[
                      {id: 'GP-2026-8841', label: 'GP-2026-8841 (Valid)'},
                      {id: 'REQ-2026-4112', label: 'REQ-2026-4112 (Pending)'},
                      {id: 'REQ-2026-4095', label: 'REQ-2026-4095 (Rejected)'},
                      {id: 'GP-2026-7105', label: 'GP-2026-7105 (Expired)'},
                      {id: 'GP-2026-7719', label: 'GP-2026-7719 (Exited)'},
                    ].map((sample) => (
                      <button
                        key={sample.id}
                        type="button"
                        onClick={() => {
                          setManualInput(sample.id);
                          runVerification(sample.id);
                        }}
                        className="rounded-md border border-slate-200 bg-[#F3F4F6] px-2.5 py-1.5 font-mono text-[11px] text-[#263247] hover:border-[#142440] cursor-pointer"
                      >
                        {sample.label}
                      </button>
                    ))}
                  </div>
                </div>
              </form>
            )}
          </div>

          {/* Right: Verification Result Card */}
          <div className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-6">
            <h2 className="font-display text-lg font-bold text-[#142440]">
              Verification Result
            </h2>

            {!verificationResult ? (
              <div className="mt-6 flex min-h-[280px] flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-[#F3F4F6]/50 p-8 text-center">
                <ShieldCheck className="h-11 w-11 text-slate-300" />
                <p className="mt-3 font-display text-base font-semibold text-[#142440]">
                  Awaiting Pass Scan or ID Lookup
                </p>
                <p className="mt-1 max-w-xs text-xs text-slate-500">
                  Scan a QR code or enter a Gate Pass ID to verify student exit eligibility.
                </p>
              </div>
            ) : (
              <div className="mt-5 space-y-5">
                {(() => {
                  const cfg = OUTCOME_STYLE[verificationResult.outcome];
                  const Icon = cfg.icon;
                  return (
                    <div className={`rounded-xl border p-4 ${cfg.containerClass}`}>
                      <div className="flex items-start gap-3">
                        <Icon className={`mt-0.5 h-6 w-6 shrink-0 ${cfg.iconClass}`} />
                        <div>
                          <p className="font-display text-base font-bold">{cfg.label}</p>
                          <p className="mt-0.5 text-xs leading-relaxed">
                            {verificationResult.message}
                          </p>
                        </div>
                      </div>
                    </div>
                  );
                })()}

                {verificationResult.request && (
                  <div className="rounded-xl border border-slate-200 bg-[#F3F4F6]/60 p-5 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
                      <div>
                        <p className="font-display text-lg font-bold text-[#142440]">
                          {verificationResult.request.studentName}
                        </p>
                        <p className="font-mono text-xs text-slate-600">
                          {verificationResult.request.rollNumber} ·{' '}
                          {verificationResult.request.passId ?? verificationResult.request.id}
                        </p>
                      </div>
                      <StatusBadge status={verificationResult.request.status} />
                    </div>

                    <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2 text-sm">
                      <div className="sm:col-span-2">
                        <dt className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                          Department
                        </dt>
                        <dd className="mt-0.5 font-medium text-[#263247]">
                          {verificationResult.request.department}
                        </dd>
                      </div>
                      <div className="sm:col-span-2">
                        <dt className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                          Reason for Leaving
                        </dt>
                        <dd className="mt-0.5 font-medium text-[#263247]">
                          {verificationResult.request.reasonDisplay}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                          Approved Departure Date
                        </dt>
                        <dd className="mt-0.5 font-mono font-semibold text-[#142440]">
                          {verificationResult.request.dateOfLeaving}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                          Approved Departure Time
                        </dt>
                        <dd className="mt-0.5 font-mono font-semibold text-[#142440]">
                          {verificationResult.request.departureTime}
                        </dd>
                      </div>
                      {verificationResult.request.exitedAt && (
                        <div className="sm:col-span-2">
                          <dt className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                            Recorded Exit Timestamp
                          </dt>
                          <dd className="mt-0.5 font-mono text-xs font-semibold text-sky-800">
                            {new Date(verificationResult.request.exitedAt).toLocaleString([], {
                              dateStyle: 'medium',
                              timeStyle: 'short',
                            })}{' '}
                            ({verificationResult.request.verifiedBySecurityName})
                          </dd>
                        </div>
                      )}
                    </dl>

                    {verificationResult.outcome === 'VALID' && (
                      <button
                        type="button"
                        onClick={handleConfirmExit}
                        className="w-full rounded-lg bg-[#FFD21F] px-6 py-3.5 text-sm font-bold text-[#142440] shadow-sm transition-colors hover:bg-[#f2c40d] cursor-pointer"
                      >
                        Confirm Exit
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* EXIT RECORDS TAB */}
      {activeTab === 'exit-records' && (
        <div className="space-y-4">
          <div className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center">
            <div>
              <h2 className="font-display text-base font-bold text-[#142440]">
                Confirmed Campus Exits ({exitedRecords.length})
              </h2>
              <p className="text-xs text-slate-500">
                Verified exit audit log with timestamps and gate officer attribution.
              </p>
            </div>
            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={exitSearch}
                onChange={(e) => setExitSearch(e.target.value)}
                placeholder="Search pass ID or student..."
                className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-xs text-[#142440] focus:border-[#142440] focus:outline-none"
              />
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
            {filteredExits.length === 0 ? (
              <div className="p-12 text-center text-sm text-slate-500">
                No exit records found matching your search.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-200 bg-[#F3F4F6]/70 text-xs font-semibold uppercase tracking-wider text-slate-600">
                    <tr>
                      <th className="px-6 py-3">Pass ID</th>
                      <th className="px-6 py-3">Student</th>
                      <th className="px-6 py-3">Department</th>
                      <th className="px-6 py-3">Reason</th>
                      <th className="px-6 py-3">Exit Date &amp; Time</th>
                      <th className="px-6 py-3">Verified By</th>
                      <th className="px-6 py-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredExits.map((rec) => (
                      <tr key={rec.id} className="hover:bg-slate-50/70">
                        <td className="px-6 py-3.5 font-mono text-xs font-bold text-[#142440] tabular-nums whitespace-nowrap">
                          {rec.passId}
                        </td>
                        <td className="px-6 py-3.5 whitespace-nowrap">
                          <p className="font-semibold text-[#142440]">{rec.studentName}</p>
                          <p className="font-mono text-xs text-slate-500">{rec.rollNumber}</p>
                        </td>
                        <td className="px-6 py-3.5 text-xs text-slate-600">{rec.department}</td>
                        <td className="px-6 py-3.5 text-[#263247]">{rec.reasonDisplay}</td>
                        <td className="px-6 py-3.5 font-mono text-xs text-[#142440] tabular-nums whitespace-nowrap">
                          {rec.exitedAt
                            ? new Date(rec.exitedAt).toLocaleString([], {
                                dateStyle: 'medium',
                                timeStyle: 'short',
                              })
                            : '—'}
                        </td>
                        <td className="px-6 py-3.5 text-xs text-slate-600 whitespace-nowrap">
                          {rec.verifiedBySecurityName ?? 'Security Desk'}
                        </td>
                        <td className="px-6 py-3.5">
                          <StatusBadge status={rec.status} />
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
    </DashboardLayout>
  );
}
