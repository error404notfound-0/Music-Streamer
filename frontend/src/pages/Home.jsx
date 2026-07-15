import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { FiPlay, FiMusic } from 'react-icons/fi';
import { songApi, playlistApi, historyApi, artistApi } from '../services/endpoints';
import { SongCard, AlbumCard, ArtistCard, PlaylistCard, Section, CardGrid } from '../components/cards';
import { GridSkeleton, EmptyState, Button } from '../components/ui';
import { useAuthStore } from '../store/authStore';
import { usePlayerStore } from '../store/playerStore';
import { coverFallback, formatTime } from '../utils/format';

const greeting = () => {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 18) return 'Good afternoon';
  return 'Good evening';
};

/** Horizontal "jump back in" strip of recently played tracks. */
const ContinueRow = ({ items }) => {
  const { playSong } = usePlayerStore();
  const queue = items.map((i) => i.song);

  return (
    <div className="mb-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {items.slice(0, 6).map(({ song, progress }) => (
        <motion.button
          key={song._id}
          whileHover={{ scale: 1.02 }}
          onClick={() => playSong(song, queue)}
          className="group flex items-center gap-3 overflow-hidden rounded-lg bg-white/5 text-left
                     transition-colors hover:bg-white/10"
        >
          <img src={song.cover || coverFallback(song.title)} alt="" className="h-16 w-16 shrink-0 object-cover" />
          <div className="min-w-0 flex-1 pr-2">
            <p className="truncate text-sm font-semibold">{song.title}</p>
            <p className="truncate text-xs text-muted">{song.artist?.name}</p>
            {progress > 0 && (
              <div className="mt-1.5 h-0.5 w-full rounded-full bg-white/15">
                <div
                  className="h-full rounded-full bg-brand"
                  style={{ width: `${Math.min(100, (progress / song.duration) * 100)}%` }}
                />
              </div>
            )}
          </div>
          <span className="mr-3 grid h-9 w-9 shrink-0 place-items-center rounded-full bg-brand text-black opacity-0 transition-opacity group-hover:opacity-100">
            <FiPlay size={15} fill="currentColor" className="ml-0.5" />
          </span>
        </motion.button>
      ))}
    </div>
  );
};

const Home = () => {
  const { user } = useAuthStore();

  const featured = useQuery({
    queryKey: ['playlists', 'featured'],
    queryFn: () => playlistApi.list({ featured: true, limit: 6 }),
  });
  const recommended = useQuery({
    queryKey: ['songs', 'recommended'],
    queryFn: () => songApi.recommended(12),
  });
  const newReleases = useQuery({
    queryKey: ['songs', 'new-releases'],
    queryFn: () => songApi.newReleases(6),
  });
  const trending = useQuery({
    queryKey: ['songs', 'trending'],
    queryFn: () => songApi.trending(6),
  });
  const history = useQuery({
    queryKey: ['history'],
    queryFn: () => historyApi.list(12),
  });
  const continueListening = useQuery({
    queryKey: ['history', 'continue'],
    queryFn: () => historyApi.continueListening(),
  });
  const artists = useQuery({
    queryKey: ['artists', 'popular'],
    queryFn: () => artistApi.popular(6),
  });

  const isEmpty =
    !trending.isLoading &&
    !trending.data?.length &&
    !newReleases.data?.length &&
    !featured.data?.items?.length;

  // A brand-new install with no seeded content.
  if (isEmpty) {
    return (
      <EmptyState
        icon={FiMusic}
        title="No music yet"
        message="The catalogue is empty. Run the backend seeder (npm run seed) or upload songs from the admin dashboard."
        action={
          user?.role === 'admin' ? (
            <Link to="/admin/songs"><Button>Upload a song</Button></Link>
          ) : null
        }
      />
    );
  }

  return (
    <div className="pt-4">
      <h1 className="mb-6 text-2xl font-bold md:text-3xl">
        {greeting()}, {user?.name?.split(' ')[0]}
      </h1>

      {continueListening.data?.length > 0 && (
        <Section title="Jump back in">
          <ContinueRow items={continueListening.data} />
        </Section>
      )}

      <Section
        title="Made for you"
        subtitle="Picked from the genres and artists you play"
        action={<Link to="/browse" className="text-xs font-semibold text-muted hover:text-white">Show all</Link>}
      >
        {recommended.isLoading ? (
          <GridSkeleton count={6} />
        ) : (
          <CardGrid>
            {recommended.data?.slice(0, 6).map((song) => (
              <SongCard key={song._id} song={song} queue={recommended.data} />
            ))}
          </CardGrid>
        )}
      </Section>

      {featured.data?.items?.length > 0 && (
        <Section title="Featured playlists" subtitle="Curated by our editors">
          <CardGrid>
            {featured.data.items.map((pl) => (
              <PlaylistCard key={pl._id} playlist={pl} />
            ))}
          </CardGrid>
        </Section>
      )}

      <Section title="Trending now" subtitle="Most played in the last 30 days">
        {trending.isLoading ? (
          <GridSkeleton count={6} />
        ) : (
          <CardGrid>
            {trending.data?.map((song) => (
              <SongCard key={song._id} song={song} queue={trending.data} />
            ))}
          </CardGrid>
        )}
      </Section>

      <Section title="New releases">
        {newReleases.isLoading ? (
          <GridSkeleton count={6} />
        ) : (
          <CardGrid>
            {newReleases.data?.map((song) => (
              <SongCard key={song._id} song={song} queue={newReleases.data} />
            ))}
          </CardGrid>
        )}
      </Section>

      {artists.data?.length > 0 && (
        <Section title="Popular artists">
          <CardGrid>
            {artists.data.map((artist) => (
              <ArtistCard key={artist._id} artist={artist} />
            ))}
          </CardGrid>
        </Section>
      )}

      {history.data?.length > 0 && (
        <Section
          title="Recently played"
          action={<Link to="/library/history" className="text-xs font-semibold text-muted hover:text-white">Show all</Link>}
        >
          <CardGrid>
            {history.data.slice(0, 6).map(({ song }) => (
              <SongCard key={song._id} song={song} queue={history.data.map((h) => h.song)} />
            ))}
          </CardGrid>
        </Section>
      )}
    </div>
  );
};

export default Home;
