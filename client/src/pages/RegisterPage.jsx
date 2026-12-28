import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Lock, Mail, User } from 'lucide-react';
import toast from 'react-hot-toast';
import AuthLayout from '../layouts/AuthLayout.jsx';
import { Button, ErrorMessage, Input, Select } from '../components/index.js';
import { useAuth } from '../hooks/useAuth.js';
import { extractApiErrors } from '../utils/errorUtils.js';
import { validateRegisterForm } from '../utils/validators.js';

function RegisterPage() {
  const navigate = useNavigate();
  const { register } = useAuth();

  const [formValues, setFormValues] = useState({
    name: '',
    email: '',
    role: 'PATIENT',
    password: '',
    confirmPassword: '',
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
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

    const validationErrors = validateRegisterForm(formValues);
    if (Object.keys(validationErrors).length > 0) {
      setFieldErrors(validationErrors);
      return;
    }

    setFieldErrors({});
    setIsSubmitting(true);

    try {
      const user = await register({
        name: formValues.name.trim(),
        email: formValues.email.trim(),
        password: formValues.password,
        role: formValues.role,
      });
      toast.success(`Account created! Welcome, ${user?.name || 'there'}.`);
      navigate(user?.role === 'DOCTOR' ? '/doctor' : '/dashboard', { replace: true });
    } catch (error) {
      const { message, fieldErrors: apiFieldErrors } = extractApiErrors(
        error,
        'Unable to create your account. Please try again.'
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
            Create your account
          </h1>
          <p className="text-sm text-muted">
            Start tracking your blood glucose readings in one calm place.
          </p>
        </div>

        <ErrorMessage
          title=""
          message={serverError}
        />

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <Input
            label="Full name"
            name="name"
            type="text"
            autoComplete="name"
            placeholder="Aarav Mehta"
            value={formValues.name}
            onChange={handleChange}
            error={fieldErrors.name}
            leftIcon={<User className="w-4 h-4" />}
            disabled={isSubmitting}
            required
          />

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

          <Select
            label="Account type"
            name="role"
            value={formValues.role}
            options={[
              { value: 'PATIENT', label: 'Patient (track my readings)' },
              { value: 'DOCTOR', label: 'Doctor (view assigned patients)' },
            ]}
            placeholder=""
            onChange={handleChange}
            disabled={isSubmitting}
          />

          <Input
            label="Password"
            name="password"
            type={showPassword ? 'text' : 'password'}
            autoComplete="new-password"
            placeholder="At least 8 characters"
            value={formValues.password}
            onChange={handleChange}
            error={fieldErrors.password}
            helperText="Use 8 or more characters (up to 72 bytes)."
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

          <Input
            label="Confirm password"
            name="confirmPassword"
            type={showConfirmPassword ? 'text' : 'password'}
            autoComplete="new-password"
            placeholder="Re-enter your password"
            value={formValues.confirmPassword}
            onChange={handleChange}
            error={fieldErrors.confirmPassword}
            leftIcon={<Lock className="w-4 h-4" />}
            disabled={isSubmitting}
            required
            rightElement={
              <button
                type="button"
                onClick={() => setShowConfirmPassword((prev) => !prev)}
                aria-label={
                  showConfirmPassword
                    ? 'Hide confirm password'
                    : 'Show confirm password'
                }
                aria-pressed={showConfirmPassword}
                className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-muted hover:text-ink hover:bg-app-bg transition-colors cursor-pointer"
              >
                {showConfirmPassword ? (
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
            {isSubmitting ? 'Creating account...' : 'Create account'}
          </Button>
        </form>

        <p className="text-center text-sm text-muted">
          Already have an account?{' '}
          <Link
            to="/login"
            className="font-semibold text-brand hover:text-brand-dark transition-colors"
          >
            Sign in
          </Link>
        </p>
      </div>
    </AuthLayout>
  );
}

export default RegisterPage;
