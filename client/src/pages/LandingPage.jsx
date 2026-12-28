import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  BarChart3,
  BookOpen,
  CalendarCheck,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  TrendingUp,
} from 'lucide-react';
import { Button, ThemeToggle } from '../components/index.js';
import HeroCarousel from '../components/HeroCarousel.jsx';
import { useAuth } from '../hooks/useAuth.js';
import heroDashboard from '../assets/hero-dashboard.jpg';
import heroRoutine from '../assets/hero-routine.jpg';
import heroDoctor from '../assets/hero-doctor.jpg';

const HERO_SLIDES = [
  {
    image: heroDashboard,
    alt: 'Tablet displaying a purple blood glucose trend chart and daily summary cards',
    badge: 'Live Overview',
    title: 'Your daily glucose story at a glance',
    caption:
      'Review averages, highs, lows, and 7-day, month-to-date, or monthly trends in seconds.',
  },
  {
    image: heroRoutine,
    alt: 'Calm morning wellness scene with a white glucometer, healthy breakfast bowl, and water',
    badge: '4 Daily Slots',
    title: 'Simple tracking around everyday meals',
    caption:
      'Log Morning (fasting), After breakfast, After lunch, and After dinner with smart validation.',
  },
  {
    image: heroDoctor,
    alt: 'Doctor and patient reviewing clean purple digital health trend charts on a laptop',
    badge: 'Doctor Portal',
    title: 'Share clarity with your care team',
    caption:
      'Assigned doctors can securely view read-only glucose summaries and trends anytime.',
  },
];

const FEATURES = [
  {
    icon: CalendarCheck,
    tone: 'bg-brand-soft text-brand',
    title: 'Four daily meal slots',
    description:
      'Record fasting, breakfast, lunch, and dinner readings with built-in 40–600 mg/dl validation and duplicate protection.',
  },
  {
    icon: BarChart3,
    tone: 'bg-success-soft text-success',
    title: 'Daily & monthly reports',
    description:
      'Switch smoothly between Daily, Month-to-date, and Previous month summaries with one-decimal averages and Redis caching.',
  },
  {
    icon: TrendingUp,
    tone: 'bg-info-soft text-info',
    title: 'Interactive trend charts',
    description:
      'Explore responsive Recharts visualizations with clear tooltips and honest gap handling for days without readings.',
  },
  {
    icon: BookOpen,
    tone: 'bg-morning-soft text-morning',
    title: 'Paginated logbook',
    description:
      'Browse your complete glucose history, filter by date, and edit or delete entries with clear confirmation dialogs.',
  },
  {
    icon: Stethoscope,
    tone: 'bg-dinner-soft text-dinner',
    title: 'Dedicated doctor portal',
    description:
      'Patients stay in control of their data while assigned doctors get a clean, read-only view of reports and trends.',
  },
  {
    icon: Sparkles,
    tone: 'bg-error-soft text-error',
    title: 'Sweety AI health assistant',
    description:
      'Ask general glucose and lifestyle questions powered by Groq, with safety guardrails and optional 7-day summary context.',
  },
];

function LandingPage() {
  const { user, isAuthenticated, isInitializing } = useAuth();
  const dashboardPath = user?.role === 'DOCTOR' ? '/doctor' : '/dashboard';

  return (
    <div className="min-h-screen bg-app-bg text-ink flex flex-col overflow-x-hidden">
      {/* Header */}
      <header className="sticky top-0 z-30 bg-surface/95 backdrop-blur-sm border-b border-line">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-2.5 shrink-0 rounded-lg">
            <span className="w-9 h-9 rounded-xl bg-brand text-white flex items-center justify-center shadow-xs">
              <Activity className="w-5 h-5" aria-hidden="true" />
            </span>
            <span className="text-lg font-bold tracking-tight text-ink">
              Sweety
            </span>
          </Link>

          <nav
            aria-label="Landing navigation"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-muted"
          >
            <a href="#features" className="hover:text-ink transition-colors">
              Features
            </a>
            <a href="#how-it-works" className="hover:text-ink transition-colors">
              How it works
            </a>
          </nav>

          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            <ThemeToggle />

            {isInitializing ? (
              <div
                className="h-9 w-28 rounded-xl bg-app-bg animate-pulse"
                aria-hidden="true"
              />
            ) : isAuthenticated ? (
              <Link to={dashboardPath}>
                <Button
                  size="sm"
                  rightIcon={<ArrowRight className="w-4 h-4" />}
                >
                  <span className="hidden sm:inline">Go to Dashboard</span>
                  <span className="sm:hidden">Dashboard</span>
                </Button>
              </Link>
            ) : (
              <>
                <Link to="/login">
                  <Button variant="ghost" size="sm">
                    Login
                  </Button>
                </Link>
                <Link to="/register">
                  <Button size="sm">Sign up</Button>
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero section */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 min-h-[calc(100vh-4rem)] flex items-center py-10 sm:py-12">
          <div className="w-full grid gap-10 lg:gap-12 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-5 space-y-6">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-brand-soft border border-brand-border text-brand-dark text-xs font-semibold">
                <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                Private &amp; calm glucose tracking
              </div>

              <h1 className="text-3xl sm:text-4xl xl:text-5xl font-bold tracking-tight text-ink leading-[1.12]">
                Small steps.{' '}
                <span className="text-brand">A clearer picture.</span>
              </h1>

              <p className="text-base text-muted leading-relaxed max-w-lg">
                Track daily blood glucose readings across four meal slots,
                understand monthly reports and trends, and share read-only
                progress with your doctor — all in one peaceful dashboard.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                {isInitializing ? (
                  <div
                    className="h-11 w-44 rounded-xl bg-surface border border-line animate-pulse"
                    aria-hidden="true"
                  />
                ) : isAuthenticated ? (
                  <Link to={dashboardPath}>
                    <Button
                      size="lg"
                      rightIcon={<ArrowRight className="w-4 h-4" />}
                    >
                      Go to Dashboard
                    </Button>
                  </Link>
                ) : (
                  <>
                    <Link to="/register">
                      <Button
                        size="lg"
                        rightIcon={<ArrowRight className="w-4 h-4" />}
                      >
                        Get started free
                      </Button>
                    </Link>
                    <Link to="/login">
                      <Button variant="secondary" size="lg">
                        Login
                      </Button>
                    </Link>
                  </>
                )}
              </div>

              <p className="text-xs text-muted">
                Secure HTTP-only cookie authentication · Light &amp; Dark themes
                · Mobile friendly
              </p>
            </div>

            <div className="lg:col-span-7">
              <HeroCarousel slides={HERO_SLIDES} />
            </div>
          </div>
        </section>

        {/* Features section */}
        <section
          id="features"
          className="border-t border-line bg-surface/60 py-16 sm:py-20"
        >
          <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-12">
            <div className="max-w-2xl mx-auto text-center space-y-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-brand">
                Features
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-ink">
                Everything you need for daily clarity
              </h2>
              <p className="text-sm sm:text-base text-muted leading-relaxed">
                Designed to make recording, reviewing, and understanding blood
                glucose logs effortless for both patients and doctors.
              </p>
            </div>

            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {FEATURES.map(({ icon: Icon, tone, title, description }) => (
                <article
                  key={title}
                  className="bg-surface rounded-2xl border border-line p-6 space-y-3.5 transition-colors hover:border-brand-border"
                  style={{ boxShadow: 'var(--shadow-card)' }}
                >
                  <div
                    className={`w-11 h-11 rounded-xl flex items-center justify-center ${tone}`}
                    aria-hidden="true"
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="text-base font-semibold text-ink">{title}</h3>
                  <p className="text-sm text-muted leading-relaxed">
                    {description}
                  </p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* How it works strip */}
        <section
          id="how-it-works"
          className="border-t border-line bg-app-bg py-14 sm:py-16"
        >
          <div className="max-w-6xl mx-auto px-4 sm:px-6">
            <div
              className="rounded-3xl bg-brand text-white p-8 sm:p-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6"
              style={{ boxShadow: 'var(--shadow-card)' }}
            >
              <div className="space-y-2 max-w-xl">
                <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">
                  Ready to simplify your glucose tracking?
                </h2>
                <p className="text-sm sm:text-base text-white/85 leading-relaxed">
                  Create a patient or doctor account in under a minute and start
                  exploring clean daily and monthly insights.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3 shrink-0">
                {isAuthenticated ? (
                  <Link to={dashboardPath}>
                    <Button
                      variant="secondary"
                      size="lg"
                      rightIcon={<ArrowRight className="w-4 h-4" />}
                    >
                      Go to Dashboard
                    </Button>
                  </Link>
                ) : (
                  <>
                    <Link to="/register">
                      <Button variant="secondary" size="lg">
                        Create account
                      </Button>
                    </Link>
                    <Link to="/login">
                      <Button
                        variant="ghost"
                        size="lg"
                        className="text-white hover:text-white hover:bg-white/15 border border-white/30"
                      >
                        Login
                      </Button>
                    </Link>
                  </>
                )}
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-line bg-surface">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
            <div className="flex items-center gap-2.5">
              <span className="w-8 h-8 rounded-xl bg-brand text-white flex items-center justify-center">
                <Activity className="w-4 h-4" aria-hidden="true" />
              </span>
              <div>
                <p className="text-base font-bold text-ink leading-none">
                  Sweety
                </p>
                <p className="text-xs text-muted mt-0.5">
                  Blood Glucose Tracker
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-5 text-sm text-muted">
              <a href="#features" className="hover:text-ink transition-colors">
                Features
              </a>
              <a
                href="#how-it-works"
                className="hover:text-ink transition-colors"
              >
                How it works
              </a>
              {isAuthenticated ? (
                <Link
                  to={dashboardPath}
                  className="font-medium text-brand hover:text-brand-dark transition-colors"
                >
                  Go to Dashboard
                </Link>
              ) : (
                <>
                  <Link to="/login" className="hover:text-ink transition-colors">
                    Login
                  </Link>
                  <Link
                    to="/register"
                    className="hover:text-ink transition-colors"
                  >
                    Sign up
                  </Link>
                </>
              )}
            </div>
          </div>

          <div className="pt-5 border-t border-line flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-muted">
            <p>
              © {new Date().getFullYear()} Sweety – Blood Glucose Tracker.
            </p>
            <p>
              For tracking and educational purposes only — not medical advice or
              diagnosis.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default LandingPage;
