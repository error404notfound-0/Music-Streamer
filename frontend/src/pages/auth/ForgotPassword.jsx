import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link } from 'react-router-dom';
import { FiMail, FiCheckCircle } from 'react-icons/fi';
import { authApi } from '../../services/endpoints';
import { Button } from '../../components/ui';
import { toast } from '../../store/toastStore';

const ForgotPassword = () => {
  const [sent, setSent] = useState(false);
  const {
    register,
    handleSubmit,
    getValues,
    formState: { errors, isSubmitting },
  } = useForm({ defaultValues: { email: '' } });

  const onSubmit = async ({ email }) => {
    try {
      await authApi.forgotPassword(email);
      // The API always reports success (it won't reveal whether the email exists).
      setSent(true);
    } catch (err) {
      toast.error(err.message);
    }
  };

  if (sent) {
    return (
      <div className="text-center">
        <div className="mx-auto mb-4 w-fit rounded-full bg-brand/15 p-4">
          <FiCheckCircle size={32} className="text-brand" />
        </div>
        <h1 className="mb-2 text-xl font-bold">Check your email</h1>
        <p className="mb-6 text-sm text-muted">
          If <span className="text-white">{getValues('email')}</span> is registered, we've sent a
          reset link. It expires in 30 minutes.
        </p>
        <p className="mb-6 rounded-lg border border-white/10 bg-white/5 p-3 text-xs text-subtle">
          No mail server configured in development? The reset link is printed in the backend console.
        </p>
        <Link to="/login">
          <Button variant="ghost" className="w-full">Back to log in</Button>
        </Link>
      </div>
    );
  }

  return (
    <div>
      <h1 className="mb-1 text-2xl font-bold">Reset your password</h1>
      <p className="mb-6 text-sm text-muted">
        Enter your email and we'll send you a link to choose a new one.
      </p>

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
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

        <Button type="submit" loading={isSubmitting} className="w-full" size="lg">
          Send reset link
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-muted">
        Remembered it? <Link to="/login" className="font-semibold text-brand hover:underline">Log in</Link>
      </p>
    </div>
  );
};

export default ForgotPassword;
