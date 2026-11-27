import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import { Alert } from '../components/ui/Alert.jsx';
import { Button } from '../components/ui/Button.jsx';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '../components/ui/Card.jsx';
import { Input } from '../components/ui/Input.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { extractApiError } from '../services/api.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: '' }));
    setApiError('');
  };

  const validate = () => {
    const nextErrors = {};
    if (!form.email.trim()) {
      nextErrors.email = 'University email is required.';
    } else if (!EMAIL_REGEX.test(form.email.trim())) {
      nextErrors.email = 'Enter a valid email address.';
    }

    if (!form.password) {
      nextErrors.password = 'Password is required.';
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setSubmitting(true);
    setApiError('');

    try {
      const loggedInUser = await login({
        email: form.email.trim(),
        password: form.password,
      });

      const fromPath = location.state?.from?.pathname;
      const fromSearch = location.state?.from?.search || '';
      const defaultPath =
        loggedInUser.role === 'admin' ? '/admin/dashboard' : '/student/dashboard';

      const canUseFromPath =
        fromPath &&
        ((loggedInUser.role === 'admin' && fromPath.startsWith('/admin')) ||
          (loggedInUser.role === 'student' && fromPath.startsWith('/student')));

      navigate(canUseFromPath ? `${fromPath}${fromSearch}` : defaultPath, {
        replace: true,
      });
    } catch (err) {
      setApiError(extractApiError(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto flex max-w-6xl items-center justify-center px-4 py-12 sm:px-6">
      <div className="w-full max-w-sm">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Sign in</CardTitle>
            <CardDescription>
              Use your student or administrator credentials.
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-4">
            {apiError && (
              <Alert variant="error" title="Sign in failed">
                {apiError}
              </Alert>
            )}

            <form onSubmit={handleSubmit} noValidate className="space-y-3.5">
              <Input
                label="University Email"
                name="email"
                type="email"
                autoComplete="email"
                placeholder="you@campus.edu"
                value={form.email}
                onChange={handleChange}
                error={errors.email}
                required
              />

              <Input
                label="Password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                placeholder="Enter password"
                value={form.password}
                onChange={handleChange}
                error={errors.password}
                required
                rightElement={
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="rounded p-1 text-slate-400 hover:text-slate-600"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                }
              />

              <Button type="submit" className="w-full" loading={submitting}>
                Sign In
              </Button>
            </form>

            <div className="border-t border-slate-100 pt-3 text-center text-xs text-slate-500">
              New student?{' '}
              <Link
                to="/register"
                className="font-medium text-orange-600 hover:text-orange-700"
              >
                Create an account
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
