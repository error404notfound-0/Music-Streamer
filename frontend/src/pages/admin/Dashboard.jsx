import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from 'recharts';
import {
  FiUsers, FiMusic, FiMic, FiDisc, FiPlay, FiDollarSign, FiTrendingUp, FiStar,
} from 'react-icons/fi';
import { adminApi } from '../../services/endpoints';
import { Skeleton } from '../../components/ui';
import { formatCount, formatCurrency } from '../../utils/format';

const CHART_COLORS = ['#1DB954', '#1ED760', '#8B5CF6', '#F59E0B', '#3B82F6', '#EF4444', '#06B6D4', '#10B981'];

/** Dark tooltip matching the theme. */
const ChartTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-white/10 bg-elevated px-3 py-2 shadow-xl">
      <p className="mb-1 text-xs font-semibold">{label}</p>
      {payload.map((p) => (
        <p key={p.name} className="text-xs" style={{ color: p.color || p.fill }}>
          {p.name}: <span className="font-bold">{formatCount(p.value)}</span>
        </p>
      ))}
    </div>
  );
};

const StatCard = ({ icon: Icon, label, value, hint, delay = 0 }) => (
  <motion.div
    initial={{ opacity: 0, y: 16 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ delay }}
    className="rounded-xl bg-card p-5"
  >
    <div className="mb-3 flex items-center justify-between">
      <span className="rounded-lg bg-brand/15 p-2.5">
        <Icon size={18} className="text-brand" />
      </span>
      {hint && <span className="text-xs text-subtle">{hint}</span>}
    </div>
    <p className="text-2xl font-extrabold">{value}</p>
    <p className="text-xs text-muted">{label}</p>
  </motion.div>
);

const Panel = ({ title, subtitle, children, className = '' }) => (
  <div className={`rounded-xl bg-card p-5 ${className}`}>
    <div className="mb-4">
      <h3 className="font-bold">{title}</h3>
      {subtitle && <p className="text-xs text-muted">{subtitle}</p>}
    </div>
    {children}
  </div>
);

const Dashboard = () => {
  const [days, setDays] = useState(30);

  const { data: stats, isLoading: statsLoading } = useQuery({
    queryKey: ['admin', 'stats'],
    queryFn: adminApi.stats,
  });

  const { data: analytics, isLoading: analyticsLoading } = useQuery({
    queryKey: ['admin', 'analytics', days],
    queryFn: () => adminApi.analytics(days),
  });

  if (statsLoading || analyticsLoading) {
    return (
      <div className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-32 rounded-xl" />)}
        </div>
        <Skeleton className="h-80 rounded-xl" />
      </div>
    );
  }

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Dashboard</h1>
          <p className="text-sm text-muted">An overview of your platform.</p>
        </div>

        <div className="flex gap-1 rounded-full bg-white/5 p-1">
          {[7, 30, 90].map((d) => (
            <button
              key={d}
              onClick={() => setDays(d)}
              className={`rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
                days === d ? 'bg-brand text-black' : 'text-muted hover:text-white'
              }`}
            >
              {d}d
            </button>
          ))}
        </div>
      </div>

      {/* ---------- Headline stats ---------- */}
      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard icon={FiUsers} label="Total users" value={formatCount(stats.users)} hint={`+${stats.newUsersThisMonth} this month`} delay={0} />
        <StatCard icon={FiPlay} label="Total plays" value={formatCount(stats.totalPlays)} delay={0.05} />
        <StatCard icon={FiDollarSign} label="Total revenue" value={formatCurrency(stats.totalRevenue)} delay={0.1} />
        <StatCard icon={FiStar} label="Premium conversion" value={`${stats.conversionRate}%`} hint={`${stats.premiumUsers} subscribers`} delay={0.15} />
      </div>

      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard icon={FiMusic} label="Songs" value={formatCount(stats.songs)} delay={0.2} />
        <StatCard icon={FiMic} label="Artists" value={formatCount(stats.artists)} delay={0.25} />
        <StatCard icon={FiDisc} label="Albums" value={formatCount(stats.albums)} delay={0.3} />
        <StatCard icon={FiTrendingUp} label="Playlists" value={formatCount(stats.playlists)} delay={0.35} />
      </div>

      {/* ---------- Time series ---------- */}
      <div className="mb-6 grid gap-4 lg:grid-cols-2">
        <Panel title="Plays over time" subtitle={`Last ${days} days`}>
          <ResponsiveContainer width="100%" height={260}>
            <AreaChart data={analytics.playsOverTime}>
              <defs>
                <linearGradient id="playsFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#1DB954" stopOpacity={0.5} />
                  <stop offset="100%" stopColor="#1DB954" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
              <XAxis dataKey="date" stroke="#7a7a7a" fontSize={11} tickLine={false} />
              <YAxis stroke="#7a7a7a" fontSize={11} tickLine={false} allowDecimals={false} />
              <Tooltip content={<ChartTooltip />} />
              <Area type="monotone" dataKey="plays" stroke="#1DB954" strokeWidth={2} fill="url(#playsFill)" />
            </AreaChart>
          </ResponsiveContainer>
          {analytics.playsOverTime.length === 0 && (
            <p className="-mt-32 pb-24 text-center text-xs text-subtle">No plays recorded in this window.</p>
          )}
        </Panel>

        <Panel title="New signups" subtitle={`Last ${days} days`}>
          <ResponsiveContainer width="100%" height={260}>
            <AreaChart data={analytics.signupsOverTime}>
              <defs>
                <linearGradient id="usersFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#8B5CF6" stopOpacity={0.5} />
                  <stop offset="100%" stopColor="#8B5CF6" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
              <XAxis dataKey="date" stroke="#7a7a7a" fontSize={11} tickLine={false} />
              <YAxis stroke="#7a7a7a" fontSize={11} tickLine={false} allowDecimals={false} />
              <Tooltip content={<ChartTooltip />} />
              <Area type="monotone" dataKey="users" stroke="#8B5CF6" strokeWidth={2} fill="url(#usersFill)" />
            </AreaChart>
          </ResponsiveContainer>
        </Panel>
      </div>

      {/* ---------- Breakdowns ---------- */}
      <div className="mb-6 grid gap-4 lg:grid-cols-3">
        <Panel title="Songs by genre" subtitle="Catalogue distribution">
          <ResponsiveContainer width="100%" height={260}>
            <PieChart>
              <Pie
                data={analytics.genreBreakdown}
                dataKey="songs"
                nameKey="name"
                cx="50%"
                cy="50%"
                innerRadius={55}
                outerRadius={95}
                paddingAngle={3}
              >
                {analytics.genreBreakdown.map((_, i) => (
                  <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} stroke="none" />
                ))}
              </Pie>
              <Tooltip content={<ChartTooltip />} />
              <Legend wrapperStyle={{ fontSize: 11 }} />
            </PieChart>
          </ResponsiveContainer>
        </Panel>

        <Panel title="Revenue by plan" subtitle="All time" className="lg:col-span-2">
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={analytics.revenueByPlan}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
              <XAxis dataKey="_id" stroke="#7a7a7a" fontSize={11} tickLine={false} />
              <YAxis stroke="#7a7a7a" fontSize={11} tickLine={false} />
              <Tooltip content={<ChartTooltip />} />
              <Bar dataKey="revenue" name="Revenue" fill="#1DB954" radius={[6, 6, 0, 0]} />
              <Bar dataKey="count" name="Subscriptions" fill="#8B5CF6" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
          {analytics.revenueByPlan.length === 0 && (
            <p className="-mt-32 pb-24 text-center text-xs text-subtle">No subscriptions yet.</p>
          )}
        </Panel>
      </div>

      {/* ---------- Top lists ---------- */}
      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Top songs" subtitle="By lifetime plays">
          <div className="space-y-1">
            {analytics.topSongs.map((song, i) => (
              <div key={song._id} className="flex items-center gap-3 rounded-lg p-2 hover:bg-white/5">
                <span className="w-5 text-center text-sm font-bold text-subtle">{i + 1}</span>
                <img src={song.cover} alt="" className="h-9 w-9 rounded object-cover" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{song.title}</p>
                  <p className="truncate text-xs text-muted">{song.artist?.name}</p>
                </div>
                <span className="text-xs font-semibold text-brand">{formatCount(song.plays)}</span>
              </div>
            ))}
            {analytics.topSongs.length === 0 && (
              <p className="py-8 text-center text-xs text-subtle">No songs uploaded yet.</p>
            )}
          </div>
        </Panel>

        <Panel title="Top artists" subtitle="By monthly listeners">
          <div className="space-y-1">
            {analytics.topArtists.map((artist, i) => (
              <div key={artist._id} className="flex items-center gap-3 rounded-lg p-2 hover:bg-white/5">
                <span className="w-5 text-center text-sm font-bold text-subtle">{i + 1}</span>
                <img src={artist.image} alt="" className="h-9 w-9 rounded-full object-cover" />
                <p className="min-w-0 flex-1 truncate text-sm font-medium">{artist.name}</p>
                <span className="text-xs font-semibold text-brand">
                  {formatCount(artist.monthlyListeners)}
                </span>
              </div>
            ))}
            {analytics.topArtists.length === 0 && (
              <p className="py-8 text-center text-xs text-subtle">No artists yet.</p>
            )}
          </div>
        </Panel>
      </div>
    </div>
  );
};

export default Dashboard;
