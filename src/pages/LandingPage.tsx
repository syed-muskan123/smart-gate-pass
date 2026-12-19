import {
  ArrowRight,
  Building2,
  CheckCircle2,
  ClipboardList,
  QrCode,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import {useState} from 'react';
import {Link} from 'react-router-dom';
import {Navbar} from '../components/Layout/Navbar';

export default function LandingPage() {
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [aboutImgFailed, setAboutImgFailed] = useState(false);

  return (
    <div className="min-h-screen flex flex-col bg-[#F3F4F6] text-[#263247]">
      <Navbar />

      <main className="flex-1">
        {/* Hero Section */}
        <section
          id="home"
          className="relative overflow-hidden bg-[#142440] pb-32 pt-20 sm:pb-36 sm:pt-28 lg:pb-44 lg:pt-32"
        >
          {/* Background Campus Imagery with Dark Navy Overlay */}
          {!heroImgFailed && (
            <img
              src="/src/assets/images/hero_campus_architecture_1797513976747.jpg"
              alt="Modern college campus walkway"
              referrerPolicy="no-referrer"
              onError={() => setHeroImgFailed(true)}
              className="absolute inset-0 h-full w-full object-cover object-center opacity-30"
            />
          )}
          <div
            className="absolute inset-0 bg-gradient-to-b from-[#142440]/85 via-[#142440]/88 to-[#1B2D4A]/95"
            aria-hidden="true"
          />

          <div className="relative mx-auto max-w-5xl px-4 text-center sm:px-6 lg:px-8">
            <h1 className="mx-auto max-w-4xl font-display text-4xl font-extrabold tracking-tight text-white [text-wrap:balance] sm:text-5xl lg:text-[3.75rem] lg:leading-[1.1]">
              Leave Campus Without the Paperwork.
            </h1>

            <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-slate-200 sm:text-lg">
              A smarter way to request, approve, and verify college gate passes. Say goodbye to
              physical signatures and unnecessary waiting.
            </p>

            <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
              <Link
                to="/login"
                className="inline-flex items-center gap-2 rounded-lg bg-[#FFD21F] px-7 py-3.5 text-sm font-bold text-[#142440] shadow-md transition-all hover:bg-[#f2c40d] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white whitespace-nowrap"
              >
                Get Started
                <ArrowRight className="h-4 w-4" />
              </Link>
              <a
                href="#features"
                className="inline-flex items-center gap-2 rounded-lg border border-white/75 bg-white/5 px-7 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFD21F] whitespace-nowrap"
              >
                Explore Features
              </a>
            </div>
          </div>
        </section>

        {/* Overlapping White Feature Cards */}
        <section
          id="features"
          className="relative z-10 mx-auto -mt-20 max-w-7xl px-4 sm:-mt-24 sm:px-6 lg:px-8"
        >
          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {/* Card 1 */}
            <div className="rounded-xl border border-slate-200/80 bg-white p-7 shadow-lg transition-transform duration-200 hover:-translate-y-1">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#FFD21F] text-[#142440]">
                <ClipboardList className="h-6 w-6" />
              </div>
              <p className="mt-5 text-[11px] font-bold uppercase tracking-wider text-[#1B2D4A]/60">
                Student Self-Service
              </p>
              <h2 className="mt-1.5 font-display text-xl font-bold text-[#142440]">
                Easy Gate Pass Requests
              </h2>
              <p className="mt-2.5 text-sm leading-relaxed text-[#263247]/80">
                Apply for permission to leave campus in just a few clicks.
              </p>
            </div>

            {/* Card 2 */}
            <div className="rounded-xl border border-slate-200/80 bg-white p-7 shadow-lg transition-transform duration-200 hover:-translate-y-1">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#FFD21F] text-[#142440]">
                <UserCheck className="h-6 w-6" />
              </div>
              <p className="mt-5 text-[11px] font-bold uppercase tracking-wider text-[#1B2D4A]/60">
                Faculty Review
              </p>
              <h2 className="mt-1.5 font-display text-xl font-bold text-[#142440]">
                Quick Faculty Approval
              </h2>
              <p className="mt-2.5 text-sm leading-relaxed text-[#263247]/80">
                Faculty members can review and approve requests digitally without physical paperwork.
              </p>
            </div>

            {/* Card 3 */}
            <div className="rounded-xl border border-slate-200/80 bg-white p-7 shadow-lg transition-transform duration-200 hover:-translate-y-1">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#FFD21F] text-[#142440]">
                <QrCode className="h-6 w-6" />
              </div>
              <p className="mt-5 text-[11px] font-bold uppercase tracking-wider text-[#1B2D4A]/60">
                Gate Verification
              </p>
              <h2 className="mt-1.5 font-display text-xl font-bold text-[#142440]">
                Secure QR Verification
              </h2>
              <p className="mt-2.5 text-sm leading-relaxed text-[#263247]/80">
                College security can verify approved gate passes instantly.
              </p>
            </div>
          </div>
        </section>

        {/* How It Works Section */}
        <section id="how-it-works" className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8 lg:py-24">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-bold uppercase tracking-widest text-[#1B2D4A]/70">
              Three-Step Digital Workflow
            </p>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-[#142440] sm:text-4xl">
              How Smart Gate Pass Works
            </h2>
            <p className="mt-3 text-base text-[#263247]/80">
              Replacing paper slips and hallway queues with a transparent, accountable exit flow.
            </p>
          </div>

          <div className="relative mt-14 grid grid-cols-1 gap-8 md:grid-cols-3">
            {/* Connecting Line (Desktop) */}
            <div
              className="pointer-events-none absolute left-[16.5%] right-[16.5%] top-12 hidden h-0.5 bg-slate-300 md:block"
              aria-hidden="true"
            />

            {/* Step 1 */}
            <div className="relative rounded-xl border border-slate-200 bg-white p-7 text-center shadow-sm">
              <div className="relative z-10 mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#142440] text-[#FFD21F] ring-8 ring-[#F3F4F6]">
                <ClipboardList className="h-6 w-6" />
              </div>
              <p className="mt-5 font-mono text-xs font-semibold text-[#1B2D4A]/70">Step 01</p>
              <h3 className="mt-1 font-display text-lg font-bold text-[#142440]">
                Student submits a gate pass request
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#263247]/80">
                Students choose their leave reason, departure date, expected departure time, and
                parent contact number from any device.
              </p>
            </div>

            {/* Step 2 */}
            <div className="relative rounded-xl border border-slate-200 bg-white p-7 text-center shadow-sm">
              <div className="relative z-10 mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#142440] text-[#FFD21F] ring-8 ring-[#F3F4F6]">
                <CheckCircle2 className="h-6 w-6" />
              </div>
              <p className="mt-5 font-mono text-xs font-semibold text-[#1B2D4A]/70">Step 02</p>
              <h3 className="mt-1 font-display text-lg font-bold text-[#142440]">
                Faculty approves or rejects the request
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#263247]/80">
                Class advisors inspect student details, add optional remarks, and approve or reject
                digitally—issuing a tamper-evident QR pass upon approval.
              </p>
            </div>

            {/* Step 3 */}
            <div className="relative rounded-xl border border-slate-200 bg-white p-7 text-center shadow-sm">
              <div className="relative z-10 mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#142440] text-[#FFD21F] ring-8 ring-[#F3F4F6]">
                <ShieldCheck className="h-6 w-6" />
              </div>
              <p className="mt-5 font-mono text-xs font-semibold text-[#1B2D4A]/70">Step 03</p>
              <h3 className="mt-1 font-display text-lg font-bold text-[#142440]">
                Security verifies the approved pass at the gate
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#263247]/80">
                Gate staff scan the QR code or enter the Pass ID to confirm exit once, logging an
                auditable timestamp and preventing duplicate reuse.
              </p>
            </div>
          </div>
        </section>

        {/* About Section */}
        <section id="about" className="border-t border-slate-200 bg-white py-20 lg:py-24">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 items-stretch gap-10 lg:grid-cols-2 lg:gap-14">
              <div className="relative min-h-[280px] overflow-hidden rounded-xl border border-slate-200 bg-[#142440]">
                {!aboutImgFailed ? (
                  <img
                    src="/src/assets/images/about_campus_gate_1797513977037.jpg"
                    alt="Modern university campus security entrance pavilion"
                    referrerPolicy="no-referrer"
                    onError={() => setAboutImgFailed(true)}
                    className="h-full w-full object-cover lg:h-full"
                  />
                ) : (
                  <div className="flex h-full min-h-[280px] flex-col items-center justify-center gap-3 p-8 text-center text-white">
                    <Building2 className="h-12 w-12 text-[#FFD21F]" />
                    <p className="font-display text-lg font-semibold">
                      Connected Campus Gate Infrastructure
                    </p>
                  </div>
                )}
              </div>

              <div className="flex flex-col justify-center">
                <p className="text-xs font-bold uppercase tracking-widest text-[#1B2D4A]/70">
                  About the Platform
                </p>
                <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-[#142440] sm:text-4xl">
                  Built to Eliminate Paper Passes Across College Campuses
                </h2>
                <p className="mt-5 text-base leading-relaxed text-[#263247]/85">
                  In most colleges, students who need to leave campus for home or urgent personal
                  matters spend hours searching for faculty offices to collect physical signatures on
                  paper slips.
                </p>
                <p className="mt-4 text-base leading-relaxed text-[#263247]/85">
                  <strong>Smart Gate Pass</strong> simplifies college exit permission, reduces
                  paperwork, saves valuable academic time, and improves real-time communication
                  between students, faculty advisors, and campus security staff.
                </p>

                <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div className="rounded-lg border border-slate-200 bg-[#F3F4F6] p-4">
                    <p className="font-display text-2xl font-bold text-[#142440] tabular-nums">
                      100%
                    </p>
                    <p className="mt-1 text-xs font-medium text-[#263247]/80">
                      Paperless approval &amp; exit logs
                    </p>
                  </div>
                  <div className="rounded-lg border border-slate-200 bg-[#F3F4F6] p-4">
                    <p className="font-display text-2xl font-bold text-[#142440] tabular-nums">
                      3 Roles
                    </p>
                    <p className="mt-1 text-xs font-medium text-[#263247]/80">
                      Student, Faculty &amp; Security
                    </p>
                  </div>
                  <div className="rounded-lg border border-slate-200 bg-[#F3F4F6] p-4">
                    <p className="font-display text-2xl font-bold text-[#142440] tabular-nums">
                      1-Scan
                    </p>
                    <p className="mt-1 text-xs font-medium text-[#263247]/80">
                      Single-use QR gate check
                    </p>
                  </div>
                </div>

                <div className="mt-8">
                  <Link
                    to="/login"
                    className="inline-flex items-center gap-2 rounded-lg bg-[#142440] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#1B2D4A]"
                  >
                    Launch Demo Portal
                    <ArrowRight className="h-4 w-4 text-[#FFD21F]" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="bg-[#142440] text-slate-300">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-8 border-b border-white/10 pb-8 md:flex-row md:items-center">
            <div className="max-w-md">
              <div className="flex items-center gap-2.5 text-white">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#FFD21F] text-[#142440]">
                  <ShieldCheck className="h-5 w-5" />
                </span>
                <span className="font-display text-lg font-bold">Smart Gate Pass</span>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-slate-300">
                A digital college gate pass system connecting students, faculty, and security staff
                with instant approvals and verifiable QR exit passes.
              </p>
            </div>

            <nav className="flex flex-wrap items-center gap-6 text-sm font-medium text-slate-200">
              <a href="/#home" className="hover:text-[#FFD21F] transition-colors">
                Home
              </a>
              <a href="/#features" className="hover:text-[#FFD21F] transition-colors">
                Features
              </a>
              <a href="/#about" className="hover:text-[#FFD21F] transition-colors">
                About
              </a>
              <Link to="/login" className="hover:text-[#FFD21F] transition-colors">
                Login
              </Link>
            </nav>
          </div>

          <div className="mt-6 flex flex-col items-start justify-between gap-3 text-xs text-slate-400 sm:flex-row sm:items-center">
            <p>Smart Gate Pass · College Campus Digitalization</p>
            <p className="font-medium text-[#FFD21F]">
              College Hackathon MVP · Demo Edition
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
