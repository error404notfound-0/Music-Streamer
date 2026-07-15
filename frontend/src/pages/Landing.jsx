import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useQuery } from '@tanstack/react-query';
import {
  FiPlay, FiHeadphones, FiDownload, FiRadio, FiHeart, FiCheck, FiZap, FiSmartphone,
} from 'react-icons/fi';
import { songApi, artistApi } from '../services/endpoints';
import { Button, GridSkeleton } from '../components/ui';
import { formatCount, coverFallback } from '../utils/format';

/* ------------------------------- data -------------------------------- */

const FEATURES = [
  { icon: FiHeadphones, title: 'Lossless-ready streaming', desc: 'Adaptive playback that keeps up with your connection, with a real audio spectrum while you listen.' },
  { icon: FiRadio, title: 'Recommendations that fit', desc: 'Your home page rebuilds itself around the genres and artists you actually play.' },
  { icon: FiHeart, title: 'Playlists, your way', desc: 'Build, reorder, collaborate and share. Like anything and find it again instantly.' },
  { icon: FiDownload, title: 'Offline listening', desc: 'Save tracks for the commute. Premium keeps your library available without signal.' },
  { icon: FiZap, title: 'Live lyrics', desc: 'Timestamped lines that follow the track and let you jump to any moment.' },
  { icon: FiSmartphone, title: 'Every screen', desc: 'A responsive interface and full keyboard shortcuts, from phone to desktop.' },
];

const TESTIMONIALS = [
  { name: 'Ava Mitchell', role: 'Product Designer', quote: 'The full-screen player is the nicest one I have used. The rotating art and synced lyrics make me want to leave it open.', avatar: 'ava' },
  { name: 'Daniel Okafor', role: 'Software Engineer', quote: 'Recommendations actually reflect what I listen to instead of pushing the same chart tracks at me every week.', avatar: 'daniel' },
  { name: 'Sofia Rossi', role: 'Music Teacher', quote: 'Speed control plus jump-to-line lyrics is the combination I needed for teaching. Nothing else does both this well.', avatar: 'sofia' },
];

const PLANS = [
  { name: 'Free', price: '$0', period: 'forever', features: ['Shuffle play', 'Ad-supported listening', 'Standard audio quality', 'Basic playlists'], cta: 'Get started', highlighted: false },
  { name: 'Premium', price: '$9.99', period: 'per month', features: ['Ad-free listening', 'Unlimited skips', 'High quality audio', 'Offline downloads', 'Premium-only tracks'], cta: 'Try Premium', highlighted: true },
  { name: 'Family', price: '$14.99', period: 'per month', features: ['Everything in Premium', 'Up to 6 accounts', 'Individual profiles', 'Parental controls', 'Shared playlists'], cta: 'Choose Family', highlighted: false },
];

/* ----------------------------- sections ------------------------------ */

const fadeUp = {
  hidden: { opacity: 0, y: 24 },
  show: { opacity: 1, y: 0, transition: { duration: 0.5 } },
};

const Nav = () => (
  <nav className="fixed inset-x-0 top-0 z-50 border-b border-white/5 bg-base/70 backdrop-blur-xl">
    <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 md:px-8">
      <Link to="/" className="flex items-center gap-2 text-lg font-extrabold">
        <span className="grid h-8 w-8 place-items-center rounded-full bg-brand text-black">♪</span>
        Music<span className="text-brand">Stream</span>
      </Link>

      <div className="hidden gap-8 text-sm font-medium text-muted md:flex">
        <a href="#features" className="hover:text-white">Features</a>
        <a href="#trending" className="hover:text-white">Trending</a>
        <a href="#pricing" className="hover:text-white">Pricing</a>
      </div>

      <div className="flex items-center gap-2">
        <Link to="/login">
          <Button variant="link" size="sm">Log in</Button>
        </Link>
        <Link to="/register">
          <Button size="sm">Sign up free</Button>
        </Link>
      </div>
    </div>
  </nav>
);

const Hero = () => (
  <section className="relative flex min-h-screen items-center overflow-hidden pt-20">
    {/* Drifting gradient blobs */}
    <div className="pointer-events-none absolute inset-0">
      <div className="absolute -left-32 top-20 h-[28rem] w-[28rem] animate-gradient-drift rounded-full bg-brand/25 blur-3xl" />
      <div className="absolute -right-32 bottom-0 h-[28rem] w-[28rem] animate-gradient-drift rounded-full bg-purple-600/20 blur-3xl" style={{ animationDelay: '6s' }} />
      <div className="absolute left-1/3 top-1/2 h-80 w-80 animate-gradient-drift rounded-full bg-emerald-400/10 blur-3xl" style={{ animationDelay: '11s' }} />
    </div>

    <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-4 md:px-8 lg:grid-cols-2">
      <motion.div initial="hidden" animate="show" variants={{ show: { transition: { staggerChildren: 0.12 } } }}>
        <motion.span
          variants={fadeUp}
          className="mb-6 inline-flex items-center gap-2 rounded-full border border-brand/30 bg-brand/10 px-4 py-1.5 text-xs font-semibold text-brand"
        >
          <FiZap size={12} /> Over 50 million tracks
        </motion.span>

        <motion.h1 variants={fadeUp} className="mb-6 text-4xl font-extrabold leading-[1.1] tracking-tight sm:text-5xl lg:text-6xl">
          Your music.
          <br />
          <span className="text-gradient">Your moment.</span>
        </motion.h1>

        <motion.p variants={fadeUp} className="mb-8 max-w-lg text-lg text-muted">
          Stream millions of songs, build the perfect playlist and discover artists picked for the
          way you actually listen. Free to start — no card required.
        </motion.p>

        <motion.div variants={fadeUp} className="flex flex-wrap gap-3">
          <Link to="/register">
            <Button size="lg" className="gap-2">
              <FiPlay fill="currentColor" size={16} /> Start listening free
            </Button>
          </Link>
          <a href="#pricing">
            <Button size="lg" variant="ghost">See Premium plans</Button>
          </a>
        </motion.div>

        <motion.div variants={fadeUp} className="mt-10 flex items-center gap-6 text-sm text-subtle">
          <div><span className="block text-2xl font-bold text-white">50M+</span>Songs</div>
          <div className="h-8 w-px bg-white/10" />
          <div><span className="block text-2xl font-bold text-white">10M+</span>Listeners</div>
          <div className="h-8 w-px bg-white/10" />
          <div><span className="block text-2xl font-bold text-white">190</span>Countries</div>
        </motion.div>
      </motion.div>

      {/* Floating album collage */}
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.7, delay: 0.2 }}
        className="relative hidden lg:block"
      >
        <div className="relative mx-auto h-[30rem] w-[30rem]">
          {[
            { seed: 'hero-1', class: 'left-0 top-8 h-52 w-52', delay: 0 },
            { seed: 'hero-2', class: 'right-4 top-0 h-40 w-40', delay: 1.2 },
            { seed: 'hero-3', class: 'bottom-8 left-16 h-44 w-44', delay: 0.6 },
            { seed: 'hero-4', class: 'bottom-0 right-0 h-56 w-56', delay: 1.8 },
          ].map((art) => (
            <motion.img
              key={art.seed}
              src={coverFallback(art.seed)}
              alt=""
              animate={{ y: [0, -14, 0] }}
              transition={{ duration: 6, repeat: Infinity, delay: art.delay, ease: 'easeInOut' }}
              className={`absolute rounded-2xl object-cover shadow-2xl shadow-black/50 ring-1 ring-white/10 ${art.class}`}
            />
          ))}
          <div className="absolute inset-0 grid place-items-center">
            <div className="grid h-20 w-20 place-items-center rounded-full bg-brand text-black shadow-2xl shadow-brand/40">
              <FiPlay size={30} fill="currentColor" className="ml-1" />
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  </section>
);

const Trending = () => {
  const { data: songs, isLoading } = useQuery({
    queryKey: ['landing', 'trending'],
    queryFn: () => songApi.trending(6),
  });

  return (
    <section id="trending" className="mx-auto max-w-7xl px-4 py-24 md:px-8">
      <div className="mb-10 text-center">
        <h2 className="heading mb-2">Trending right now</h2>
        <p className="text-muted">What everyone's playing this week.</p>
      </div>

      {isLoading ? (
        <GridSkeleton count={6} />
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
          {songs?.map((song, i) => (
            <motion.div
              key={song._id}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.06 }}
              className="group rounded-xl bg-card p-3 transition-colors hover:bg-elevated"
            >
              <div className="relative mb-3 overflow-hidden rounded-lg">
                <img
                  src={song.cover || coverFallback(song.title)}
                  alt={song.title}
                  loading="lazy"
                  className="aspect-square w-full object-cover transition-transform duration-500 group-hover:scale-110"
                />
                <Link
                  to="/register"
                  className="absolute inset-0 grid place-items-center bg-black/50 opacity-0 transition-opacity group-hover:opacity-100"
                >
                  <span className="grid h-11 w-11 place-items-center rounded-full bg-brand text-black">
                    <FiPlay size={18} fill="currentColor" className="ml-0.5" />
                  </span>
                </Link>
              </div>
              <p className="truncate text-sm font-semibold">{song.title}</p>
              <p className="truncate text-xs text-muted">{song.artist?.name}</p>
            </motion.div>
          ))}
        </div>
      )}
    </section>
  );
};

const Artists = () => {
  const { data: artists } = useQuery({
    queryKey: ['landing', 'artists'],
    queryFn: () => artistApi.popular(6),
  });

  if (!artists?.length) return null;

  return (
    <section className="mx-auto max-w-7xl px-4 py-24 md:px-8">
      <div className="mb-10 text-center">
        <h2 className="heading mb-2">Popular artists</h2>
        <p className="text-muted">The names on everyone's rotation.</p>
      </div>

      <div className="grid grid-cols-3 gap-6 sm:grid-cols-6">
        {artists.map((artist, i) => (
          <motion.div
            key={artist._id}
            initial={{ opacity: 0, scale: 0.9 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            transition={{ delay: i * 0.06 }}
            className="text-center"
          >
            <img
              src={artist.image || coverFallback(artist.name)}
              alt={artist.name}
              loading="lazy"
              className="mx-auto mb-3 aspect-square w-full rounded-full object-cover ring-2 ring-transparent transition-all hover:ring-brand"
            />
            <p className="truncate text-sm font-semibold">{artist.name}</p>
            <p className="text-xs text-muted">{formatCount(artist.monthlyListeners)} listeners</p>
          </motion.div>
        ))}
      </div>
    </section>
  );
};

const Features = () => (
  <section id="features" className="relative overflow-hidden py-24">
    <div className="pointer-events-none absolute left-1/2 top-0 h-96 w-96 -translate-x-1/2 rounded-full bg-brand/10 blur-3xl" />

    <div className="relative mx-auto max-w-7xl px-4 md:px-8">
      <div className="mb-14 text-center">
        <h2 className="heading mb-2">Built for people who love music</h2>
        <p className="mx-auto max-w-xl text-muted">
          Every detail tuned for listening, not for looking busy.
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {FEATURES.map((f, i) => (
          <motion.div
            key={f.title}
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: i * 0.08 }}
            className="glass group rounded-2xl p-6 transition-colors hover:border-brand/30"
          >
            <div className="mb-4 w-fit rounded-xl bg-brand/15 p-3 transition-transform group-hover:scale-110">
              <f.icon size={22} className="text-brand" />
            </div>
            <h3 className="mb-2 font-semibold">{f.title}</h3>
            <p className="text-sm leading-relaxed text-muted">{f.desc}</p>
          </motion.div>
        ))}
      </div>
    </div>
  </section>
);

const Testimonials = () => (
  <section className="mx-auto max-w-7xl px-4 py-24 md:px-8">
    <div className="mb-14 text-center">
      <h2 className="heading mb-2">Loved by listeners</h2>
      <p className="text-muted">What people say after switching.</p>
    </div>

    <div className="grid gap-6 md:grid-cols-3">
      {TESTIMONIALS.map((t, i) => (
        <motion.figure
          key={t.name}
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ delay: i * 0.1 }}
          className="rounded-2xl bg-card p-6"
        >
          <div className="mb-4 flex gap-0.5 text-brand">
            {Array.from({ length: 5 }).map((_, s) => (
              <span key={s}>★</span>
            ))}
          </div>
          <blockquote className="mb-6 text-sm leading-relaxed text-muted">“{t.quote}”</blockquote>
          <figcaption className="flex items-center gap-3">
            <img src={coverFallback(t.avatar)} alt="" className="h-10 w-10 rounded-full object-cover" />
            <div>
              <p className="text-sm font-semibold">{t.name}</p>
              <p className="text-xs text-subtle">{t.role}</p>
            </div>
          </figcaption>
        </motion.figure>
      ))}
    </div>
  </section>
);

const Pricing = () => (
  <section id="pricing" className="mx-auto max-w-7xl px-4 py-24 md:px-8">
    <div className="mb-14 text-center">
      <h2 className="heading mb-2">Pick your plan</h2>
      <p className="text-muted">Start free. Upgrade whenever you want. Cancel anytime.</p>
    </div>

    <div className="grid gap-6 md:grid-cols-3">
      {PLANS.map((plan, i) => (
        <motion.div
          key={plan.name}
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ delay: i * 0.1 }}
          className={`relative rounded-2xl p-8 ${
            plan.highlighted
              ? 'border-2 border-brand bg-gradient-to-b from-brand/10 to-transparent md:-mt-4 md:mb-4'
              : 'bg-card'
          }`}
        >
          {plan.highlighted && (
            <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-brand px-4 py-1 text-xs font-bold text-black">
              MOST POPULAR
            </span>
          )}

          <h3 className="mb-1 text-lg font-bold">{plan.name}</h3>
          <p className="mb-6">
            <span className="text-4xl font-extrabold">{plan.price}</span>
            <span className="text-sm text-muted"> / {plan.period}</span>
          </p>

          <ul className="mb-8 space-y-3">
            {plan.features.map((f) => (
              <li key={f} className="flex items-start gap-2 text-sm text-muted">
                <FiCheck className="mt-0.5 shrink-0 text-brand" size={15} />
                {f}
              </li>
            ))}
          </ul>

          <Link to="/register" className="block">
            <Button variant={plan.highlighted ? 'primary' : 'ghost'} className="w-full" size="lg">
              {plan.cta}
            </Button>
          </Link>
        </motion.div>
      ))}
    </div>
  </section>
);

const Footer = () => (
  <footer className="border-t border-white/10 bg-black/40">
    <div className="mx-auto max-w-7xl px-4 py-14 md:px-8">
      <div className="grid gap-10 md:grid-cols-4">
        <div>
          <Link to="/" className="mb-4 flex items-center gap-2 text-lg font-extrabold">
            <span className="grid h-8 w-8 place-items-center rounded-full bg-brand text-black">♪</span>
            Music<span className="text-brand">Stream</span>
          </Link>
          <p className="text-sm text-muted">
            Millions of songs and podcasts. No credit card needed to start.
          </p>
        </div>

        {[
          { title: 'Company', links: ['About', 'Jobs', 'Newsroom', 'Communities'] },
          { title: 'Useful links', links: ['Support', 'Mobile app', 'Gift cards', 'Developers'] },
          { title: 'Legal', links: ['Privacy', 'Terms', 'Cookies', 'Licences'] },
        ].map((col) => (
          <div key={col.title}>
            <h4 className="mb-4 text-xs font-bold uppercase tracking-wider text-subtle">{col.title}</h4>
            <ul className="space-y-2.5">
              {col.links.map((l) => (
                <li key={l}>
                  <a href="#top" className="text-sm text-muted transition-colors hover:text-white">{l}</a>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-white/10 pt-6 sm:flex-row">
        <p className="text-xs text-subtle">© {new Date().getFullYear()} Music Stream. A portfolio project.</p>
        <p className="text-xs text-subtle">Built with React, Express and MongoDB.</p>
      </div>
    </div>
  </footer>
);

const Landing = () => (
  <div id="top" className="min-h-screen bg-base">
    <Nav />
    <Hero />
    <Trending />
    <Artists />
    <Features />
    <Testimonials />
    <Pricing />
    <Footer />
  </div>
);

export default Landing;
