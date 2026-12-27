import { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  CheckCircle2,
  Droplets,
  RefreshCw,
  Server,
  ShieldCheck,
  AlertCircle,
} from 'lucide-react';
import { checkApiHealth } from './services/healthService.js';

function App() {
  const [health, setHealth] = useState(null);
  const [status, setStatus] = useState('loading');
  const [errorMessage, setErrorMessage] = useState('');

  const loadHealth = useCallback(async () => {
    setStatus('loading');
    setErrorMessage('');

    try {
      const data = await checkApiHealth();
      setHealth(data);
      setStatus('connected');
    } catch (error) {
      setHealth(null);
      setStatus('error');
      setErrorMessage(
        error.response?.data?.message ||
          'Unable to reach the backend API. Make sure the server is running on port 5000.'
      );
    }
  }, []);

  useEffect(() => {
    loadHealth();
  }, [loadHealth]);

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-primary-600 text-white flex items-center justify-center shadow-sm">
              <Droplets className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <span className="text-lg font-semibold text-slate-900 tracking-tight">
                Sweety
              </span>
              <span className="hidden sm:inline text-sm text-slate-500 ml-2">
                Blood Glucose Tracker
              </span>
            </div>
          </div>

          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-lavender-50 text-primary-700 border border-lavender-200">
            <Activity className="w-3.5 h-3.5" aria-hidden="true" />
            Module 1 Ready
          </span>
        </div>
      </header>

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-12 flex flex-col justify-center">
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 sm:p-10">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-lavender-100 text-primary-700 text-xs font-medium mb-4">
              Healthcare Dashboard Foundation
            </div>
            <h1 className="text-3xl sm:text-4xl font-bold text-slate-900 tracking-tight">
              Welcome to Sweety
            </h1>
            <p className="mt-3 text-slate-600 text-base leading-relaxed">
              A clean, simple blood glucose tracking application for recording daily
              readings and reviewing daily, month-to-date, and monthly reports.
            </p>
          </div>

          <div className="mt-8 grid gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-5">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2 text-sm font-semibold text-slate-800">
                  <Server className="w-4 h-4 text-primary-600" aria-hidden="true" />
                  Backend API Status
                </div>
                <button
                  type="button"
                  onClick={loadHealth}
                  disabled={status === 'loading'}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-primary-700 hover:text-primary-600 disabled:opacity-50 transition-colors cursor-pointer"
                  aria-label="Refresh backend API status"
                >
                  <RefreshCw
                    className={`w-3.5 h-3.5 ${status === 'loading' ? 'animate-spin' : ''}`}
                    aria-hidden="true"
                  />
                  Retry
                </button>
              </div>

              {status === 'loading' && (
                <p className="text-sm text-slate-500">Checking connection to /api/health...</p>
              )}

              {status === 'connected' && health && (
                <div className="space-y-2">
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-medium border border-emerald-200">
                    <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                    Connected ({health.status})
                  </div>
                  <p className="text-sm text-slate-700">{health.message}</p>
                  <p className="text-xs text-slate-500">
                    Env: <span className="font-medium text-slate-700">{health.environment}</span>
                    {' · '}
                    Checked: {new Date(health.timestamp).toLocaleTimeString()}
                  </p>
                </div>
              )}

              {status === 'error' && (
                <div className="space-y-2">
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-rose-50 text-rose-700 text-xs font-medium border border-rose-200">
                    <AlertCircle className="w-3.5 h-3.5" aria-hidden="true" />
                    Disconnected
                  </div>
                  <p className="text-sm text-rose-700">{errorMessage}</p>
                </div>
              )}
            </div>

            <div className="rounded-xl border border-lavender-200 bg-lavender-50/70 p-5">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-800 mb-3">
                <ShieldCheck className="w-4 h-4 text-primary-600" aria-hidden="true" />
                Environment Details
              </div>
              <dl className="space-y-2 text-sm">
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-600">Frontend</dt>
                  <dd className="font-medium text-slate-900">React + Vite (Port 5173)</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-600">Backend</dt>
                  <dd className="font-medium text-slate-900">Express ESM (Port 5000)</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-600">API Proxy</dt>
                  <dd className="font-medium text-slate-900">/api → localhost:5000</dd>
                </div>
              </dl>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

export default App;
