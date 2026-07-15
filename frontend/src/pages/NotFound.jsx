import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Button } from '../components/ui';

const NotFound = () => (
  <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-base p-6 text-center">
    <div className="pointer-events-none absolute inset-0">
      <div className="absolute left-1/4 top-1/4 h-72 w-72 animate-gradient-drift rounded-full bg-brand/15 blur-3xl" />
      <div className="absolute bottom-1/4 right-1/4 h-72 w-72 animate-gradient-drift rounded-full bg-purple-600/15 blur-3xl" style={{ animationDelay: '4s' }} />
    </div>

    <motion.div
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      className="relative"
    >
      <p className="text-gradient text-8xl font-extrabold md:text-9xl">404</p>
      <h1 className="mb-3 mt-4 text-2xl font-bold">We couldn't find that page</h1>
      <p className="mx-auto mb-8 max-w-sm text-sm text-muted">
        The link may be broken, or the page may have been removed.
      </p>

      <div className="flex flex-wrap justify-center gap-3">
        <Link to="/home"><Button size="lg">Back to home</Button></Link>
        <Link to="/search"><Button size="lg" variant="ghost">Search music</Button></Link>
      </div>
    </motion.div>
  </div>
);

export default NotFound;
