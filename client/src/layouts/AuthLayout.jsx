import { Link } from 'react-router-dom';
import { Activity } from 'lucide-react';
import { ThemeToggle } from '../components/index.js';

function AuthIllustration() {
  return (
    <svg
      viewBox="0 0 480 280"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="w-full max-w-md mx-auto h-auto"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="sweetySkyGlow" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.02" />
        </linearGradient>
        <linearGradient id="sweetyHillBack" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#A990FA" stopOpacity="0.38" />
          <stop offset="100%" stopColor="#5735C9" stopOpacity="0.18" />
        </linearGradient>
        <linearGradient id="sweetyHillFront" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.26" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.06" />
        </linearGradient>
      </defs>

      {/* Soft rounded backdrop card */}
      <rect
        x="16"
        y="16"
        width="448"
        height="248"
        rx="28"
        fill="url(#sweetySkyGlow)"
        stroke="#FFFFFF"
        strokeOpacity="0.2"
        strokeWidth="1.5"
      />

      {/* Calm horizon sun */}
      <circle cx="372" cy="82" r="28" fill="#FFFFFF" fillOpacity="0.2" />
      <circle cx="372" cy="82" r="16" fill="#FFFFFF" fillOpacity="0.38" />

      {/* Subtle horizontal grid guide lines */}
      <line x1="48" y1="104" x2="432" y2="104" stroke="#FFFFFF" strokeOpacity="0.1" strokeDasharray="4 6" />
      <line x1="48" y1="146" x2="432" y2="146" stroke="#FFFFFF" strokeOpacity="0.1" strokeDasharray="4 6" />
      <line x1="48" y1="188" x2="432" y2="188" stroke="#FFFFFF" strokeOpacity="0.1" strokeDasharray="4 6" />

      {/* Distant rolling landscape */}
      <path
        d="M16 206 C92 152, 168 184, 248 148 C326 112, 396 154, 464 134 L464 236 C464 251.464 451.464 264 436 264 L44 264 C28.536 264 16 251.464 16 236 Z"
        fill="url(#sweetyHillBack)"
      />

      {/* Foreground calm hills */}
      <path
        d="M16 220 C110 180, 198 228, 304 192 C376 168, 424 188, 464 176 L464 236 C464 251.464 451.464 264 436 264 L44 264 C28.536 264 16 251.464 16 236 Z"
        fill="url(#sweetyHillFront)"
      />

      {/* Steady glucose rhythm curve */}
      <path
        d="M64 166 C98 166, 114 132, 148 132 C182 132, 196 154, 232 146 C268 138, 286 112, 322 122 C356 132, 376 126, 412 114"
        stroke="#FFFFFF"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Reading data point markers */}
      <circle cx="64" cy="166" r="5" fill="#16A394" stroke="#FFFFFF" strokeWidth="2.5" />
      <circle cx="148" cy="132" r="5" fill="#FFFFFF" stroke="#5735C9" strokeWidth="2" />
      <circle cx="232" cy="146" r="5" fill="#16A394" stroke="#FFFFFF" strokeWidth="2.5" />
      <circle cx="322" cy="122" r="6" fill="#FFFFFF" stroke="#7047EB" strokeWidth="2.5" />
      <circle cx="412" cy="114" r="5" fill="#16A394" stroke="#FFFFFF" strokeWidth="2.5" />

      {/* Minimal floating status pill */}
      <rect
        x="48"
        y="46"
        width="138"
        height="34"
        rx="17"
        fill="#FFFFFF"
        fillOpacity="0.16"
        stroke="#FFFFFF"
        strokeOpacity="0.28"
      />
      <circle cx="68" cy="63" r="5" fill="#16A394" />
      <rect x="82" y="59" width="84" height="8" rx="4" fill="#FFFFFF" fillOpacity="0.72" />
    </svg>
  );
}

function AuthLayout({ children }) {
  return (
    <div className="min-h-screen bg-surface grid lg:grid-cols-2">
      {/* Left branding panel (desktop) */}
      <aside
        className="hidden lg:flex flex-col justify-between p-10 xl:p-14 text-white relative overflow-hidden"
        style={{
          background:
            'linear-gradient(145deg, #7047EB 0%, #5735C9 58%, #3F249E 100%)',
        }}
      >
        <Link
          to="/"
          className="relative z-10 inline-flex items-center gap-3 w-fit rounded-xl hover:opacity-90 transition-opacity"
        >
          <span className="w-10 h-10 rounded-xl bg-white/15 border border-white/25 flex items-center justify-center">
            <Activity className="w-5 h-5 text-white" aria-hidden="true" />
          </span>
          <div>
            <p className="text-lg font-bold tracking-tight leading-none">Sweety</p>
            <p className="text-xs text-white/75 mt-1">Blood Glucose Tracker</p>
          </div>
        </Link>

        <div className="relative z-10 my-auto py-10 space-y-8 max-w-lg mx-auto w-full">
          <AuthIllustration />

          <div className="space-y-3 text-center">
            <h2 className="text-3xl xl:text-4xl font-bold tracking-tight leading-tight">
              Small steps. A clearer picture.
            </h2>
            <p className="text-sm xl:text-base text-white/80 leading-relaxed max-w-md mx-auto">
              Record daily glucose readings across meal slots and review clear
              daily, month-to-date, and monthly trends with confidence.
            </p>
          </div>
        </div>

        <p className="relative z-10 text-xs text-white/65">
          Private, personal glucose tracking built for everyday clarity.
        </p>
      </aside>

      {/* Right form panel */}
      <main className="relative flex flex-col justify-center items-center px-4 py-10 sm:px-8 bg-surface">
        <div className="absolute top-4 right-4 sm:top-6 sm:right-6">
          <ThemeToggle />
        </div>

        {/* Compact brand header on mobile/tablet */}
        <Link
          to="/"
          className="lg:hidden flex items-center gap-2.5 mb-8 rounded-xl hover:opacity-90 transition-opacity"
        >
          <span className="w-9 h-9 rounded-xl bg-brand text-white flex items-center justify-center shadow-xs">
            <Activity className="w-5 h-5" aria-hidden="true" />
          </span>
          <div>
            <p className="text-lg font-bold tracking-tight text-ink leading-none">
              Sweety
            </p>
            <p className="text-xs text-muted mt-0.5">Blood Glucose Tracker</p>
          </div>
        </Link>

        <div className="w-full max-w-md">{children}</div>
      </main>
    </div>
  );
}

export default AuthLayout;
