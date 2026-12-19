import {Menu, ShieldCheck, X} from 'lucide-react';
import {useState} from 'react';
import {Link, useNavigate} from 'react-router-dom';
import {useGatePass} from '../../context/GatePassContext';

export function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const {currentUser} = useGatePass();
  const navigate = useNavigate();

  const handlePrimaryAction = () => {
    setMobileOpen(false);
    if (currentUser) {
      navigate(`/${currentUser.role}`);
    } else {
      navigate('/login');
    }
  };

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-[#142440]/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-8 px-4 py-3.5 sm:px-6 lg:px-8">
        {/* Zone 1: Brand Wordmark */}
        <Link
          to="/"
          className="flex items-center gap-2.5 text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFD21F] rounded-md"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#FFD21F] text-[#142440]">
            <ShieldCheck className="h-5 w-5" />
          </span>
          <span className="font-display">Smart Gate Pass</span>
        </Link>

        {/* Zone 2: Concise Navigation Links */}
        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-200">
          <a
            href="/#home"
            className="hover:text-[#FFD21F] transition-colors whitespace-nowrap shrink-0"
          >
            Home
          </a>
          <a
            href="/#features"
            className="hover:text-[#FFD21F] transition-colors whitespace-nowrap shrink-0"
          >
            Features
          </a>
          <a
            href="/#how-it-works"
            className="hover:text-[#FFD21F] transition-colors whitespace-nowrap shrink-0"
          >
            How It Works
          </a>
          <a
            href="/#about"
            className="hover:text-[#FFD21F] transition-colors whitespace-nowrap shrink-0"
          >
            About
          </a>
        </nav>

        {/* Zone 3: Single Primary Action */}
        <div className="hidden md:flex items-center shrink-0">
          <button
            type="button"
            onClick={handlePrimaryAction}
            className="rounded-lg bg-[#FFD21F] px-5 py-2 text-sm font-semibold text-[#142440] shadow-sm transition-colors hover:bg-[#f2c40d] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white whitespace-nowrap shrink-0 cursor-pointer"
          >
            {currentUser ? 'Dashboard' : 'Login'}
          </button>
        </div>

        {/* Mobile Menu Trigger */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label="Toggle navigation menu"
          className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-slate-200 hover:bg-white/10 md:hidden cursor-pointer"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile Dropdown */}
      {mobileOpen && (
        <div className="border-t border-white/10 bg-[#142440] px-4 py-4 md:hidden">
          <nav className="flex flex-col gap-3 text-sm font-medium text-slate-200">
            <a
              href="/#home"
              onClick={() => setMobileOpen(false)}
              className="rounded-md px-3 py-2 hover:bg-white/10 hover:text-[#FFD21F]"
            >
              Home
            </a>
            <a
              href="/#features"
              onClick={() => setMobileOpen(false)}
              className="rounded-md px-3 py-2 hover:bg-white/10 hover:text-[#FFD21F]"
            >
              Features
            </a>
            <a
              href="/#how-it-works"
              onClick={() => setMobileOpen(false)}
              className="rounded-md px-3 py-2 hover:bg-white/10 hover:text-[#FFD21F]"
            >
              How It Works
            </a>
            <a
              href="/#about"
              onClick={() => setMobileOpen(false)}
              className="rounded-md px-3 py-2 hover:bg-white/10 hover:text-[#FFD21F]"
            >
              About
            </a>
            <button
              type="button"
              onClick={handlePrimaryAction}
              className="mt-2 w-full rounded-lg bg-[#FFD21F] px-4 py-2.5 text-center text-sm font-semibold text-[#142440] cursor-pointer"
            >
              {currentUser ? 'Open Dashboard' : 'Login'}
            </button>
          </nav>
        </div>
      )}
    </header>
  );
}
