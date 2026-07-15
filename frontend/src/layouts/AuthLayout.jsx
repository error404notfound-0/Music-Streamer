import { Outlet, Link } from 'react-router-dom';
import { motion } from 'framer-motion';

/** Centred card shell for login/register/password screens. */
const AuthLayout = () => (
  <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-base p-4">
    {/* Floating brand gradients */}
    <div className="pointer-events-none absolute inset-0">
      <div className="absolute -left-40 -top-40 h-96 w-96 animate-gradient-drift rounded-full bg-brand/25 blur-3xl" />
      <div
        className="absolute -bottom-40 -right-40 h-96 w-96 animate-gradient-drift rounded-full bg-purple-600/20 blur-3xl"
        style={{ animationDelay: '5s' }}
      />
      <div
        className="absolute left-1/2 top-1/3 h-72 w-72 animate-gradient-drift rounded-full bg-emerald-400/10 blur-3xl"
        style={{ animationDelay: '9s' }}
      />
    </div>

    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="relative w-full max-w-md"
    >
      <Link to="/" className="mb-8 flex items-center justify-center gap-2 text-2xl font-extrabold">
        <span className="grid h-9 w-9 place-items-center rounded-full bg-brand text-black">♪</span>
        Music<span className="text-brand">Stream</span>
      </Link>

      <div className="glass rounded-2xl p-6 shadow-2xl sm:p-8">
        <Outlet />
      </div>

      <p className="mt-6 text-center text-xs text-subtle">
        By continuing you agree to our Terms of Service and Privacy Policy.
      </p>
    </motion.div>
  </div>
);

export default AuthLayout;
