import { useForm } from 'react-hook-form';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { FiLock } from 'react-icons/fi';
import { authApi } from '../../services/endpoints';
import { Button } from '../../components/ui';
import { toast } from '../../store/toastStore';

const ResetPassword = () => {
  const { token } = useParams();
  const navigate = useNavigate();

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm({ defaultValues: { password: '', confirm: '' } });

  const onSubmit = async ({ password }) => {
    try {
      await authApi.resetPassword(token, password);
      toast.success('Password updated. Please log in.');
      navigate('/login', { replace: true });
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div>
      <h1 className="mb-1 text-2xl font-bold">Choose a new password</h1>
      <p className="mb-6 text-sm text-muted">
        For your security, this will sign you out of all other devices.
      </p>

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
        <div>
          <label htmlFor="password" className="mb-1.5 block text-sm font-medium">New password</label>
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
          {errors.password && <p className="mt-1 text-xs text-red-400">{errors.password.message}</p>}
        </div>

        <div>
          <label htmlFor="confirm" className="mb-1.5 block text-sm font-medium">Confirm password</label>
          <div className="relative">
            <FiLock className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-subtle" size={16} />
            <input
              id="confirm"
              type="password"
              autoComplete="new-password"
              placeholder="Repeat it"
              className="input pl-10"
              {...register('confirm', {
                required: 'Please confirm your password',
                validate: (v) => v === watch('password') || 'Passwords do not match',
              })}
            />
          </div>
          {errors.confirm && <p className="mt-1 text-xs text-red-400">{errors.confirm.message}</p>}
        </div>

        <Button type="submit" loading={isSubmitting} className="w-full" size="lg">
          Reset password
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-muted">
        <Link to="/login" className="font-semibold text-brand hover:underline">Back to log in</Link>
      </p>
    </div>
  );
};

export default ResetPassword;
