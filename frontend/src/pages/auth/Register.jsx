import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import { GoogleLogin } from '@react-oauth/google';
import { FiUser, FiMail, FiLock } from 'react-icons/fi';
import { useAuthStore } from '../../store/authStore';
import { Button } from '../../components/ui';
import { toast } from '../../store/toastStore';

/** Live password strength meter — mirrors the server's rules. */
const strengthOf = (pw = '') => {
  let score = 0;
  if (pw.length >= 8) score++;
  if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) score++;
  if (/\d/.test(pw)) score++;
  if (/[^A-Za-z0-9]/.test(pw)) score++;
  return score;
};

const METER = [
  { label: '', color: '' },
  { label: 'Weak', color: 'bg-red-500' },
  { label: 'Fair', color: 'bg-amber-500' },
  { label: 'Good', color: 'bg-blue-500' },
  { label: 'Strong', color: 'bg-brand' },
];

const Register = () => {
  const navigate = useNavigate();
  const { register: signUp, loginWithGoogle } = useAuthStore();

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm({ defaultValues: { name: '', email: '', password: '' } });

  const password = watch('password', '');
  const score = strengthOf(password);

  const onSubmit = async (values) => {
    try {
      const user = await signUp(values);
      toast.success(`Welcome to Music Stream, ${user.name.split(' ')[0]}!`);
      navigate('/home', { replace: true });
    } catch (err) {
      toast.error(err.message);
    }
  };

  const onGoogle = async (res) => {
    try {
      await loginWithGoogle(res.credential);
      navigate('/home', { replace: true });
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div>
      <h1 className="mb-1 text-2xl font-bold">Create your account</h1>
      <p className="mb-6 text-sm text-muted">Millions of songs. Free to start.</p>

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
        <div>
          <label htmlFor="name" className="mb-1.5 block text-sm font-medium">Name</label>
          <div className="relative">
            <FiUser className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-subtle" size={16} />
            <input
              id="name"
              placeholder="Your name"
              className="input pl-10"
              {...register('name', {
                required: 'Name is required',
                maxLength: { value: 60, message: 'Name is too long' },
              })}
            />
          </div>
          {errors.name && <p className="mt-1 text-xs text-red-400">{errors.name.message}</p>}
        </div>

        <div>
          <label htmlFor="email" className="mb-1.5 block text-sm font-medium">Email</label>
          <div className="relative">
            <FiMail className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-subtle" size={16} />
            <input
              id="email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              className="input pl-10"
              {...register('email', {
                required: 'Email is required',
                pattern: { value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: 'Enter a valid email' },
              })}
            />
          </div>
          {errors.email && <p className="mt-1 text-xs text-red-400">{errors.email.message}</p>}
        </div>

        <div>
          <label htmlFor="password" className="mb-1.5 block text-sm font-medium">Password</label>
          <div className="relative">
            <FiLock className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-subtle" size={16} />
            <input
              id="password"
              type="password"
              autoComplete="new-password"
              placeholder="At least 8 characters"
              className="input pl-10"
              {...register('password', {
                required: 'Password is required',
                minLength: { value: 8, message: 'At least 8 characters' },
                validate: {
                  hasLetter: (v) => /[a-zA-Z]/.test(v) || 'Must contain a letter',
                  hasNumber: (v) => /\d/.test(v) || 'Must contain a number',
                },
              })}
            />
          </div>

          {password && (
            <div className="mt-2 flex items-center gap-2">
              <div className="flex flex-1 gap-1">
                {[1, 2, 3, 4].map((i) => (
                  <span
                    key={i}
                    className={`h-1 flex-1 rounded-full transition-colors ${
                      i <= score ? METER[score].color : 'bg-white/10'
                    }`}
                  />
                ))}
              </div>
              <span className="w-12 text-right text-xs text-muted">{METER[score].label}</span>
            </div>
          )}
          {errors.password && <p className="mt-1 text-xs text-red-400">{errors.password.message}</p>}
        </div>

        <Button type="submit" loading={isSubmitting} className="w-full" size="lg">
          Sign Up
        </Button>
      </form>

      {import.meta.env.VITE_GOOGLE_CLIENT_ID && (
        <>
          <div className="my-6 flex items-center gap-3 text-xs text-subtle">
            <span className="h-px flex-1 bg-white/10" /> OR <span className="h-px flex-1 bg-white/10" />
          </div>
          <div className="flex justify-center">
            <GoogleLogin
              onSuccess={onGoogle}
              onError={() => toast.error('Google sign-up failed')}
              theme="filled_black"
              shape="pill"
              text="signup_with"
              width="320"
            />
          </div>
        </>
      )}

      <p className="mt-6 text-center text-sm text-muted">
        Already have an account?{' '}
        <Link to="/login" className="font-semibold text-brand hover:underline">Log in</Link>
      </p>
    </div>
  );
};

export default Register;
