import { Link } from 'react-router-dom';
import { Activity } from 'lucide-react';
import { Button, Card } from '../components/index.js';

function RegisterPage() {
  return (
    <div className="min-h-screen bg-app-bg flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-md space-y-6">
        <div className="flex flex-col items-center text-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-brand text-white flex items-center justify-center shadow-xs">
            <Activity className="w-6 h-6" aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-ink">
              Create your account
            </h1>
            <p className="mt-1 text-sm text-muted">
              Registration form will be connected in the Authentication module.
            </p>
          </div>
        </div>

        <Card>
          <div className="space-y-4 text-center">
            <p className="text-sm text-muted">
              Temporary placeholder page for the <code className="text-ink font-medium">/register</code> route.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5">
              <Link to="/login" className="w-full sm:w-auto">
                <Button variant="secondary" fullWidth>
                  Back to Login
                </Button>
              </Link>
              <Link to="/dashboard" className="w-full sm:w-auto">
                <Button fullWidth>Go to Overview</Button>
              </Link>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}

export default RegisterPage;
