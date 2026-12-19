import {
  ArrowLeft,
  Cloud,
  GraduationCap,
  Lock,
  Mail,
  RotateCcw,
  Shield,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import {FormEvent, useEffect, useState} from 'react';
import {Link, useNavigate} from 'react-router-dom';
import {toast} from 'sonner';
import {useGatePass} from '../context/GatePassContext';
import {DEMO_ACCOUNTS} from '../data/mockData';
import {UserRole} from '../types/gatePass';

const ROLE_META: Record<
  UserRole,
  {
    label: string;
    shortTitle: string;
    description: string;
    icon: typeof GraduationCap;
  }
> = {
  [UserRole.STUDENT]: {
    label: 'Student',
    shortTitle: 'Student Portal',
    description: 'Apply for gate passes, track approval status, and access your digital QR pass.',
    icon: GraduationCap,
  },
  [UserRole.FACULTY]: {
    label: 'Faculty / Class Teacher',
    shortTitle: 'Faculty Advisor Portal',
    description:
      'Review student requests, inspect parent contact details, and approve or reject passes.',
    icon: UserCheck,
  },
  [UserRole.SECURITY]: {
    label: 'Security Staff',
    shortTitle: 'Gate Security Desk',
    description: 'Scan QR codes or verify Pass IDs and confirm single-use student campus exits.',
    icon: Shield,
  },
};

export default function LoginPage() {
  const {
    currentUser,
    authReady,
    loginWithGoogle,
    loginWithCredentials,
    loginAsDemoRole,
    resetDemoData,
  } = useGatePass();
  const navigate = useNavigate();

  const [selectedRole, setSelectedRole] = useState<UserRole>(UserRole.STUDENT);
  const [email, setEmail] = useState(DEMO_ACCOUNTS[0].email);
  const [password, setPassword] = useState(DEMO_ACCOUNTS[0].password);
  const [error, setError] = useState<string | null>(null);
  const [googleBusy, setGoogleBusy] = useState(false);

  useEffect(() => {
    if (authReady && currentUser) {
      navigate(`/${currentUser.role}`, {replace: true});
    }
  }, [authReady, currentUser, navigate]);

  const handleRoleSwitch = (role: UserRole) => {
    setSelectedRole(role);
    setError(null);
    const demo = DEMO_ACCOUNTS.find((a) => a.role === role);
    if (demo) {
      setEmail(demo.email);
      setPassword(demo.password);
    }
  };

  const handleGoogleLogin = async () => {
    setError(null);
    setGoogleBusy(true);
    const res = await loginWithGoogle();
    setGoogleBusy(false);
    if (!res.ok) {
      setError(res.error ?? 'Google sign-in failed.');
      return;
    }
    toast.success('Signed in with Google (Cloud Firestore active).');
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!email.trim() || !password.trim()) {
      setError('Please enter both your college email and password.');
      return;
    }

    const res = loginWithCredentials(selectedRole, email, password);
    if (!res.ok) {
      setError(res.error ?? 'Authentication failed.');
      return;
    }

    toast.success(`Signed in as ${ROLE_META[selectedRole].label}`);
    navigate(`/${selectedRole}`);
  };

  const handleQuickDemo = (role: UserRole) => {
    loginAsDemoRole(role);
    toast.success(`Demo access granted: ${ROLE_META[role].shortTitle}`);
    navigate(`/${role}`);
  };

  const handleResetDemo = () => {
    resetDemoData();
    toast.success('Demo sample requests and notifications restored to initial state.');
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F3F4F6] text-[#263247]">
      {/* Compact Header */}
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
          <Link to="/" className="flex items-center gap-2.5 text-[#142440]">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#FFD21F] text-[#142440]">
              <ShieldCheck className="h-5 w-5" />
            </span>
            <span className="font-display text-lg font-bold tracking-tight">Smart Gate Pass</span>
          </Link>
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#263247] hover:text-[#142440]"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Home
          </Link>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-6xl flex-1 items-center px-4 py-10 sm:px-6 lg:py-14">
        <div className="grid w-full grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
          {/* Left: Google Firebase Auth + Controlled Role Login */}
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8 lg:col-span-7">
            <h1 className="font-display text-2xl font-bold text-[#142440] sm:text-3xl">
              Sign in to Smart Gate Pass
            </h1>
            <p className="mt-2 text-sm text-[#263247]/80">
              Sign in with Google for live Cloud Firestore persistence, or use a controlled demo
              account for instant role exploration.
            </p>

            {/* Firebase Google Login */}
            <div className="mt-6 rounded-xl border border-slate-200 bg-[#F3F4F6]/70 p-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-2.5">
                  <Cloud className="h-5 w-5 text-[#142440] shrink-0" />
                  <div>
                    <p className="text-sm font-bold text-[#142440]">
                      Firebase Cloud Account
                    </p>
                    <p className="text-xs text-slate-600">
                      Real-time Firestore sync across Student, Faculty, and Security views.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={googleBusy}
                  onClick={() => void handleGoogleLogin()}
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#142440] px-5 py-2.5 text-xs font-bold text-white shadow-xs transition-colors hover:bg-[#1B2D4A] disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {googleBusy ? 'Signing in...' : 'Sign in with Google'}
                </button>
              </div>
            </div>

            <div className="my-6 flex items-center gap-3 text-xs font-medium text-slate-400">
              <span className="h-px flex-1 bg-slate-200" />
              <span>OR USE DEMO ROLE CREDENTIALS</span>
              <span className="h-px flex-1 bg-slate-200" />
            </div>

            {/* Role Selector Tabs */}
            <div className="grid grid-cols-1 gap-2 rounded-lg bg-[#F3F4F6] p-1.5 sm:grid-cols-3">
              {(Object.keys(ROLE_META) as UserRole[]).map((role) => {
                const Icon = ROLE_META[role].icon;
                const active = selectedRole === role;
                return (
                  <button
                    key={role}
                    type="button"
                    onClick={() => handleRoleSwitch(role)}
                    className={`flex items-center justify-center gap-2 rounded-md px-3 py-2.5 text-xs font-semibold transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#142440] text-white shadow-sm'
                        : 'text-[#263247] hover:bg-white/70'
                    }`}
                  >
                    <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-[#FFD21F]' : ''}`} />
                    <span className="truncate">{ROLE_META[role].label}</span>
                  </button>
                );
              })}
            </div>

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              {error && (
                <div
                  role="alert"
                  className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
                >
                  {error}
                </div>
              )}

              <div>
                <label
                  htmlFor="login-email"
                  className="block text-xs font-semibold uppercase tracking-wider text-[#263247]"
                >
                  College Email
                </label>
                <div className="relative mt-1.5">
                  <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="login-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@college.edu"
                    className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-10 pr-4 text-sm text-[#142440] focus:border-[#142440] focus:outline-none focus:ring-2 focus:ring-[#142440]/15"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="login-password"
                  className="block text-xs font-semibold uppercase tracking-wider text-[#263247]"
                >
                  Password
                </label>
                <div className="relative mt-1.5">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="login-password"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter password"
                    className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-10 pr-4 text-sm text-[#142440] focus:border-[#142440] focus:outline-none focus:ring-2 focus:ring-[#142440]/15"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full rounded-lg bg-[#FFD21F] px-5 py-3 text-sm font-bold text-[#142440] shadow-sm transition-colors hover:bg-[#f2c40d] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#142440] cursor-pointer"
              >
                Sign In as {ROLE_META[selectedRole].label}
              </button>
            </form>
          </div>

          {/* Right: Judge Quick-Explore Demo Accounts */}
          <div className="rounded-xl bg-[#142440] p-6 text-white shadow-sm sm:p-8 lg:col-span-5">
            <h2 className="font-display text-xl font-bold text-white">
              Hackathon Judge Demo Access
            </h2>
            <p className="mt-2 text-sm text-slate-300">
              Use Google Sign-In on the left for Cloud Firestore, or jump straight into any
              pre-populated demo dashboard below.
            </p>

            <div className="mt-6 space-y-3.5">
              {DEMO_ACCOUNTS.map((account) => {
                const meta = ROLE_META[account.role];
                const Icon = meta.icon;
                return (
                  <div
                    key={account.id}
                    className="rounded-lg border border-white/15 bg-[#1B2D4A] p-4 transition-colors hover:border-[#FFD21F]/60"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3">
                        <img
                          src={account.avatarUrl}
                          alt={account.name}
                          referrerPolicy="no-referrer"
                          className="h-10 w-10 rounded-full object-cover border border-white/20 shrink-0"
                        />
                        <div>
                          <div className="flex items-center gap-1.5 text-xs font-semibold text-[#FFD21F]">
                            <Icon className="h-3.5 w-3.5" />
                            <span>{meta.label}</span>
                          </div>
                          <p className="mt-0.5 font-display text-sm font-bold text-white">
                            {account.name}
                          </p>
                          <p className="mt-0.5 font-mono text-[11px] text-slate-300">
                            {account.email} · {account.password}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleQuickDemo(account.role)}
                        className="rounded-md bg-[#FFD21F] px-3 py-1.5 text-xs font-bold text-[#142440] transition-colors hover:bg-[#f2c40d] whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        Enter Demo
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="mt-6 flex items-center justify-between border-t border-white/15 pt-4">
              <span className="text-xs text-slate-300">Reset local demo data?</span>
              <button
                type="button"
                onClick={handleResetDemo}
                className="inline-flex items-center gap-1.5 rounded-md border border-white/25 px-3 py-1.5 text-xs font-medium text-white hover:bg-white/10 cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset Demo Data
              </button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
