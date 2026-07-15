import { useParams } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { FiPlay, FiShuffle } from 'react-icons/fi';
import { HiBadgeCheck } from 'react-icons/hi';
import { artistApi } from '../services/endpoints';
import { SongRow, AlbumCard, Section, CardGrid } from '../components/cards';
import { Button, Skeleton, RowSkeleton } from '../components/ui';
import { usePlayerStore } from '../store/playerStore';
import { toast } from '../store/toastStore';
import { formatCount, coverFallback } from '../utils/format';

const ArtistPage = () => {
  const { id } = useParams();
  const qc = useQueryClient();
  const { playSong, toggleShuffle } = usePlayerStore();

  const { data: artist, isLoading } = useQuery({
    queryKey: ['artist', id],
    queryFn: () => artistApi.get(id),
  });

  const followMutation = useMutation({
    mutationFn: () => artistApi.follow(artist._id),
    onSuccess: (res) => {
      toast.success(res.isFollowing ? `Following ${artist.name}` : `Unfollowed ${artist.name}`);
      qc.invalidateQueries({ queryKey: ['artist', id] });
    },
    onError: (err) => toast.error(err.message),
  });

  if (isLoading) {
    return (
      <div className="-mx-4 md:-mx-6">
        <Skeleton className="h-72 w-full" />
        <div className="p-6">
          {Array.from({ length: 5 }).map((_, i) => <RowSkeleton key={i} />)}
        </div>
      </div>
    );
  }

  if (!artist) return null;

  const playAll = () => artist.songs?.length && playSong(artist.songs[0], artist.songs);

  const shufflePlay = () => {
    if (!artist.songs?.length) return;
    const random = artist.songs[Math.floor(Math.random() * artist.songs.length)];
    playSong(random, artist.songs);
    toggleShuffle();
  };

  return (
    <div className="-mx-4 md:-mx-6">
      {/* ---------- Hero ---------- */}
      <div className="relative h-72 overflow-hidden md:h-80">
        <img
          src={artist.coverImage || artist.image || coverFallback(artist.name)}
          alt=""
          className="h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-base via-base/60 to-transparent" />

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="absolute bottom-0 left-0 right-0 p-4 md:p-8"
        >
          {artist.verified && (
            <span className="mb-2 flex items-center gap-1.5 text-sm font-medium">
              <HiBadgeCheck className="text-brand" size={20} /> Verified Artist
            </span>
          )}
          <h1 className="mb-2 text-4xl font-extrabold tracking-tight md:text-6xl">{artist.name}</h1>
          <p className="text-sm text-muted">
            {formatCount(artist.monthlyListeners)} monthly listeners · {formatCount(artist.followerCount)} followers
          </p>
        </motion.div>
      </div>

      {/* ---------- Actions ---------- */}
      <div className="flex flex-wrap items-center gap-3 p-4 md:p-6">
        <button
          onClick={playAll}
          disabled={!artist.songs?.length}
          aria-label="Play"
          className="grid h-14 w-14 place-items-center rounded-full bg-brand text-black
                     transition-transform hover:scale-105 active:scale-95 disabled:opacity-40"
        >
          <FiPlay size={24} fill="currentColor" className="ml-1" />
        </button>

        <button
          onClick={shufflePlay}
          disabled={!artist.songs?.length}
          aria-label="Shuffle play"
          className="p-3 text-muted hover:text-white disabled:opacity-40"
        >
          <FiShuffle size={22} />
        </button>

        <Button
          variant={artist.isFollowing ? 'subtle' : 'ghost'}
          size="sm"
          loading={followMutation.isPending}
          onClick={() => followMutation.mutate()}
        >
          {artist.isFollowing ? 'Following' : 'Follow'}
        </Button>
      </div>

      <div className="px-4 md:px-6">
        {/* ---------- Popular ---------- */}
        <Section title="Popular">
          {artist.songs?.length ? (
            <div className="rounded-xl bg-card/40 p-2">
              {artist.songs.slice(0, 10).map((song, i) => (
                <SongRow key={song._id} song={song} index={i} queue={artist.songs} />
              ))}
            </div>
          ) : (
            <p className="py-8 text-center text-sm text-subtle">No songs yet.</p>
          )}
        </Section>

        {/* ---------- Discography ---------- */}
        {artist.albums?.length > 0 && (
          <Section title="Discography">
            <CardGrid>
              {artist.albums.map((album) => (
                <AlbumCard key={album._id} album={{ ...album, artist }} />
              ))}
            </CardGrid>
          </Section>
        )}

        {/* ---------- Bio ---------- */}
        {artist.bio && (
          <Section title="About">
            <div className="rounded-xl bg-card p-6">
              <p className="max-w-3xl leading-relaxed text-muted">{artist.bio}</p>
            </div>
          </Section>
        )}
      </div>
    </div>
  );
};

export default ArtistPage;
