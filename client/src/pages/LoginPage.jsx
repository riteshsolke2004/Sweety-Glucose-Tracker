import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Lock, Mail } from 'lucide-react';
import toast from 'react-hot-toast';
import AuthLayout from '../layouts/AuthLayout.jsx';
import { Button, ErrorMessage, Input } from '../components/index.js';
import { useAuth } from '../hooks/useAuth.js';
import { extractApiErrors } from '../utils/errorUtils.js';
import { validateLoginForm } from '../utils/validators.js';

function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { login } = useAuth();

  const [formValues, setFormValues] = useState({ email: '', password: '' });
  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setFormValues((prev) => ({ ...prev, [name]: value }));
    if (fieldErrors[name]) {
      setFieldErrors((prev) => ({ ...prev, [name]: '' }));
    }
    if (serverError) {
      setServerError('');
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setServerError('');

    const validationErrors = validateLoginForm(formValues);
    if (Object.keys(validationErrors).length > 0) {
      setFieldErrors(validationErrors);
      return;
    }

    setFieldErrors({});
    setIsSubmitting(true);

    try {
      const user = await login({
        email: formValues.email.trim(),
        password: formValues.password,
      });
      toast.success(`Welcome back, ${user?.name || 'there'}!`);
      const fromPath = location.state?.from?.pathname;
      const targetPath =
        user?.role === 'DOCTOR'
          ? '/doctor'
          : fromPath && fromPath !== '/doctor'
            ? fromPath
            : '/dashboard';
      navigate(targetPath, { replace: true });
    } catch (error) {
      const { message, fieldErrors: apiFieldErrors } = extractApiErrors(
        error,
        'Unable to sign in. Please check your credentials.'
      );
      setFieldErrors(apiFieldErrors);
      if (Object.keys(apiFieldErrors).length === 0) {
        setServerError(message);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthLayout>
      <div className="space-y-6">
        <div className="space-y-1.5">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-ink">
            Welcome back
          </h1>
          <p className="text-sm text-muted">
            Sign in to view your glucose logbook and reports.
          </p>
        </div>

        <ErrorMessage
          title=""
          message={serverError}
        />

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <Input
            label="Email address"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={formValues.email}
            onChange={handleChange}
            error={fieldErrors.email}
            leftIcon={<Mail className="w-4 h-4" />}
            disabled={isSubmitting}
            required
          />

          <Input
            label="Password"
            name="password"
            type={showPassword ? 'text' : 'password'}
            autoComplete="current-password"
            placeholder="Enter your password"
            value={formValues.password}
            onChange={handleChange}
            error={fieldErrors.password}
            leftIcon={<Lock className="w-4 h-4" />}
            disabled={isSubmitting}
            required
            rightElement={
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                aria-pressed={showPassword}
                className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-muted hover:text-ink hover:bg-app-bg transition-colors cursor-pointer"
              >
                {showPassword ? (
                  <EyeOff className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <Eye className="w-4 h-4" aria-hidden="true" />
                )}
              </button>
            }
          />

          <Button
            type="submit"
            size="lg"
            fullWidth
            isLoading={isSubmitting}
            className="mt-2"
          >
            {isSubmitting ? 'Signing in...' : 'Sign in'}
          </Button>
        </form>

        <p className="text-center text-sm text-muted">
          New to Sweety?{' '}
          <Link
            to="/register"
            className="font-semibold text-brand hover:text-brand-dark transition-colors"
          >
            Create account
          </Link>
        </p>
      </div>
    </AuthLayout>
  );
}

export default LoginPage;
