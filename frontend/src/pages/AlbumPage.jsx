import { useParams, Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { FiPlay, FiHeart, FiClock } from 'react-icons/fi';
import { albumApi, favoriteApi } from '../services/endpoints';
import { SongRow } from '../components/cards';
import { Skeleton, RowSkeleton } from '../components/ui';
import { usePlayerStore } from '../store/playerStore';
import { toast } from '../store/toastStore';
import { formatDuration, formatDate, coverFallback } from '../utils/format';

const AlbumPage = () => {
  const { id } = useParams();
  const qc = useQueryClient();
  const { playSong } = usePlayerStore();

  const { data: album, isLoading } = useQuery({
    queryKey: ['album', id],
    queryFn: () => albumApi.get(id),
  });

  const likeMutation = useMutation({
    mutationFn: () => favoriteApi.toggle('Album', album._id),
    onSuccess: (res) => {
      toast.success(res.isFavorite ? 'Saved to your library' : 'Removed from your library');
      qc.invalidateQueries({ queryKey: ['album', id] });
    },
    onError: (err) => toast.error(err.message),
  });

  if (isLoading) {
    return (
      <div className="pt-6">
        <div className="mb-8 flex flex-col gap-6 md:flex-row">
          <Skeleton className="h-56 w-56 rounded-lg" />
          <div className="flex-1 space-y-3 pt-8">
            <Skeleton className="h-4 w-16" />
            <Skeleton className="h-12 w-2/3" />
            <Skeleton className="h-4 w-1/3" />
          </div>
        </div>
        {Array.from({ length: 6 }).map((_, i) => <RowSkeleton key={i} />)}
      </div>
    );
  }

  if (!album) return null;

  const cover = album.cover || coverFallback(album.title);
  const playAll = () => album.songs?.length && playSong(album.songs[0], album.songs);

  return (
    <div>
      {/* ---------- Header ---------- */}
      <div className="relative -mx-4 mb-6 px-4 pb-6 pt-8 md:-mx-6 md:px-6">
        {/* Blurred cover as an ambient backdrop */}
        <div className="absolute inset-0 -z-10 overflow-hidden">
          <img src={cover} alt="" className="h-full w-full scale-110 object-cover opacity-25 blur-3xl" />
          <div className="absolute inset-0 bg-gradient-to-b from-transparent to-base" />
        </div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col items-center gap-6 text-center md:flex-row md:items-end md:text-left"
        >
          <img
            src={cover}
            alt={album.title}
            className="h-48 w-48 rounded-lg object-cover shadow-2xl shadow-black/50 md:h-56 md:w-56"
          />
          <div className="min-w-0 flex-1">
            <p className="mb-2 text-xs font-bold uppercase tracking-wider">{album.type}</p>
            <h1 className="mb-4 text-3xl font-extrabold tracking-tight md:text-5xl lg:text-6xl">
              {album.title}
            </h1>
            <div className="flex flex-wrap items-center justify-center gap-1.5 text-sm text-muted md:justify-start">
              <Link to={`/artist/${album.artist?._id}`} className="font-semibold text-white hover:underline">
                {album.artist?.name}
              </Link>
              <span>·</span>
              <span>{formatDate(album.releaseDate)}</span>
              <span>·</span>
              <span>{album.songCount} songs, {formatDuration(album.totalDuration)}</span>
            </div>
          </div>
        </motion.div>
      </div>

      {/* ---------- Actions ---------- */}
      <div className="mb-6 flex items-center gap-5">
        <button
          onClick={playAll}
          disabled={!album.songs?.length}
          aria-label="Play album"
          className="grid h-14 w-14 place-items-center rounded-full bg-brand text-black
                     transition-transform hover:scale-105 active:scale-95 disabled:opacity-40"
        >
          <FiPlay size={24} fill="currentColor" className="ml-1" />
        </button>

        <button
          onClick={() => likeMutation.mutate()}
          aria-label={album.isFavorite ? 'Remove from library' : 'Save to library'}
          className={`transition-colors ${album.isFavorite ? 'text-brand' : 'text-muted hover:text-white'}`}
        >
          <FiHeart size={28} fill={album.isFavorite ? 'currentColor' : 'none'} />
        </button>
      </div>

      {/* ---------- Track list ---------- */}
      {album.songs?.length ? (
        <div className="rounded-xl bg-card/40 p-2">
          {/* Column headers */}
          <div className="grid grid-cols-[24px_1fr_auto] items-center gap-4 border-b border-white/10 px-3 pb-2 text-xs uppercase tracking-wider text-subtle md:grid-cols-[24px_1fr_120px_auto]">
            <span>#</span>
            <span>Title</span>
            <span className="hidden md:block">Plays</span>
            <span className="pr-2"><FiClock size={14} /></span>
          </div>

          {album.songs.map((song, i) => (
            <SongRow key={song._id} song={song} index={i} queue={album.songs} showCover={false} />
          ))}
        </div>
      ) : (
        <p className="py-16 text-center text-sm text-subtle">This album has no tracks yet.</p>
      )}
    </div>
  );
};

export default AlbumPage;
