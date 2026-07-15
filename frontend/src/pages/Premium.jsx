import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { FiCheck, FiStar, FiX } from 'react-icons/fi';
import { userApi } from '../services/endpoints';
import { useAuthStore } from '../store/authStore';
import { Button, Spinner } from '../components/ui';
import { toast } from '../store/toastStore';
import { formatCurrency, formatDate } from '../utils/format';

/** Marketing copy per plan id (the prices come from the API). */
const PLAN_COPY = {
  premium_monthly: {
    tagline: 'Everything unlocked, month to month.',
    features: ['Ad-free listening', 'Unlimited skips', 'High quality audio', 'Offline downloads', 'Premium-only tracks'],
    highlighted: true,
  },
  premium_yearly: {
    tagline: 'Two months free versus monthly.',
    features: ['Everything in Premium Monthly', 'Save ~17% annually', 'Priority new releases', 'Cancel anytime'],
    highlighted: false,
  },
  family: {
    tagline: 'Premium for the whole household.',
    features: ['Everything in Premium', 'Up to 6 accounts', 'Individual profiles', 'Parental controls', 'Shared playlists'],
    highlighted: false,
  },
};

const COMPARISON = [
  ['Music library', true, true],
  ['Shuffle play', true, true],
  ['Ad-free listening', false, true],
  ['Unlimited skips', false, true],
  ['High quality audio', false, true],
  ['Offline downloads', false, true],
  ['Premium-only tracks', false, true],
];

const Premium = () => {
  const { user, setUser, isPremium } = useAuthStore();
  const qc = useQueryClient();

  const { data: plans, isLoading } = useQuery({ queryKey: ['plans'], queryFn: userApi.plans });
  const { data: subscription } = useQuery({ queryKey: ['subscription'], queryFn: userApi.subscription });

  const subscribe = useMutation({
    mutationFn: (plan) => userApi.subscribe(plan),
    onSuccess: (sub) => {
      toast.success('Welcome to Premium! 🎉');
      setUser({ ...user, isPremium: true, premiumUntil: sub.endDate });
      qc.invalidateQueries({ queryKey: ['subscription'] });
    },
    onError: (err) => toast.error(err.message),
  });

  const cancel = useMutation({
    mutationFn: () => userApi.cancel(),
    onSuccess: () => {
      toast.info('Subscription cancelled. You keep access until the period ends.');
      qc.invalidateQueries({ queryKey: ['subscription'] });
    },
    onError: (err) => toast.error(err.message),
  });

  if (isLoading) {
    return (
      <div className="flex justify-center py-24">
        <Spinner size={32} className="text-brand" />
      </div>
    );
  }

  const paidPlans = plans?.filter((p) => p.id !== 'free') ?? [];

  return (
    <div className="relative pt-4">
      {/* Ambient gradients */}
      <div className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-96 overflow-hidden">
        <div className="absolute -left-20 top-0 h-72 w-72 animate-gradient-drift rounded-full bg-brand/20 blur-3xl" />
        <div className="absolute -right-20 top-10 h-72 w-72 animate-gradient-drift rounded-full bg-purple-500/20 blur-3xl" style={{ animationDelay: '5s' }} />
      </div>

      {/* ---------- Header ---------- */}
      <div className="mb-12 text-center">
        <span className="mb-4 inline-flex items-center gap-2 rounded-full border border-brand/30 bg-brand/10 px-4 py-1.5 text-xs font-bold text-brand">
          <FiStar size={12} /> PREMIUM
        </span>
        <h1 className="mb-3 text-3xl font-extrabold tracking-tight md:text-5xl">
          Listen without limits
        </h1>
        <p className="mx-auto max-w-lg text-muted">
          No ads. Unlimited skips. Offline downloads. Cancel whenever you like.
        </p>
      </div>

      {/* ---------- Active subscription ---------- */}
      {isPremium() && subscription && (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="mx-auto mb-10 max-w-2xl rounded-2xl border border-brand/30 bg-brand/10 p-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="mb-1 flex items-center gap-2 font-bold text-brand">
                <FiStar size={15} /> Your plan is active
              </p>
              <p className="text-sm text-muted">
                {subscription.plan.replace(/_/g, ' ')} · renews {formatDate(subscription.endDate)}
              </p>
            </div>
            {subscription.status === 'active' ? (
              <Button variant="ghost" size="sm" loading={cancel.isPending} onClick={() => cancel.mutate()}>
                Cancel plan
              </Button>
            ) : (
              <span className="text-xs font-semibold text-amber-400">Cancelled — active until period end</span>
            )}
          </div>
        </motion.div>
      )}

      {/* ---------- Plans ---------- */}
      <div className="mb-16 grid gap-6 md:grid-cols-3">
        {paidPlans.map((plan, i) => {
          const copy = PLAN_COPY[plan.id] ?? { tagline: '', features: [] };
          const isCurrent = subscription?.plan === plan.id && isPremium();

          return (
            <motion.div
              key={plan.id}
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.1 }}
              className={`relative rounded-2xl p-8 ${
                copy.highlighted
                  ? 'border-2 border-brand bg-gradient-to-b from-brand/10 to-transparent'
                  : 'bg-card'
              }`}
            >
              {copy.highlighted && (
                <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-brand px-4 py-1 text-xs font-bold text-black">
                  MOST POPULAR
                </span>
              )}

              <h3 className="mb-1 text-lg font-bold">{plan.name}</h3>
              <p className="mb-4 text-xs text-muted">{copy.tagline}</p>

              <p className="mb-6">
                <span className="text-4xl font-extrabold">{formatCurrency(plan.price)}</span>
                <span className="text-sm text-muted">
                  {' '}/ {plan.months === 12 ? 'year' : 'month'}
                </span>
              </p>

              <ul className="mb-8 space-y-3">
                {copy.features.map((f) => (
                  <li key={f} className="flex items-start gap-2 text-sm text-muted">
                    <FiCheck className="mt-0.5 shrink-0 text-brand" size={15} />
                    {f}
                  </li>
                ))}
              </ul>

              <Button
                variant={copy.highlighted ? 'primary' : 'ghost'}
                className="w-full"
                size="lg"
                disabled={isCurrent}
                loading={subscribe.isPending && subscribe.variables === plan.id}
                onClick={() => subscribe.mutate(plan.id)}
              >
                {isCurrent ? 'Current plan' : `Get ${plan.name}`}
              </Button>
            </motion.div>
          );
        })}
      </div>

      {/* ---------- Comparison ---------- */}
      <div className="mx-auto max-w-2xl">
        <h2 className="mb-6 text-center text-xl font-bold">Free vs Premium</h2>
        <div className="overflow-hidden rounded-xl bg-card">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-white/10 text-xs uppercase tracking-wider text-subtle">
                <th className="p-4 text-left font-semibold">Feature</th>
                <th className="p-4 text-center font-semibold">Free</th>
                <th className="p-4 text-center font-semibold text-brand">Premium</th>
              </tr>
            </thead>
            <tbody>
              {COMPARISON.map(([label, free, premium]) => (
                <tr key={label} className="border-b border-white/5 last:border-0">
                  <td className="p-4 text-muted">{label}</td>
                  <td className="p-4 text-center">
                    {free ? <FiCheck className="mx-auto text-brand" size={16} /> : <FiX className="mx-auto text-subtle" size={16} />}
                  </td>
                  <td className="p-4 text-center">
                    {premium ? <FiCheck className="mx-auto text-brand" size={16} /> : <FiX className="mx-auto text-subtle" size={16} />}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Be honest about the mock checkout. */}
        <p className="mt-6 rounded-lg border border-amber-500/20 bg-amber-500/10 p-4 text-center text-xs text-amber-200/80">
          Demo checkout — no payment provider is connected. Subscribing grants the Premium role
          immediately so the entitlement logic can be tested end to end.
        </p>
      </div>
    </div>
  );
};

export default Premium;
