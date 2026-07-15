import { useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { FiHeart, FiClock, FiMusic, FiPlus, FiTrash2, FiDisc, FiMic } from 'react-icons/fi';
import { favoriteApi, historyApi, playlistApi } from '../services/endpoints';
import { SongRow, AlbumCard, ArtistCard, PlaylistCard, CardGrid } from '../components/cards';
import { Button, Modal, EmptyState, RowSkeleton, GridSkeleton } from '../components/ui';
import { usePlayerStore } from '../store/playerStore';
import { toast } from '../store/toastStore';
import { timeAgo } from '../utils/format';

const TABS = [
  { key: 'liked', label: 'Liked Songs', icon: FiHeart },
  { key: 'albums', label: 'Albums', icon: FiDisc },
  { key: 'artists', label: 'Artists', icon: FiMic },
  { key: 'playlists', label: 'Playlists', icon: FiMusic },
  { key: 'history', label: 'Recently Played', icon: FiClock },
];

/** Create-playlist dialog. */
const CreatePlaylistModal = ({ open, onClose }) => {
  const [form, setForm] = useState({ name: '', description: '', isPublic: true });
  const qc = useQueryClient();
  const navigate = useNavigate();

  const mutation = useMutation({
    mutationFn: () => playlistApi.create(form),
    onSuccess: (playlist) => {
      toast.success('Playlist created');
      qc.invalidateQueries({ queryKey: ['playlists'] });
      onClose();
      navigate(`/playlist/${playlist._id}`);
    },
    onError: (err) => toast.error(err.message),
  });

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Create playlist"
      footer={
        <>
          <Button variant="ghost" size="sm" onClick={onClose}>Cancel</Button>
          <Button
            size="sm"
            loading={mutation.isPending}
            disabled={!form.name.trim()}
            onClick={() => mutation.mutate()}
          >
            Create
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <div>
          <label className="mb-1.5 block text-sm font-medium">Name</label>
          <input
            autoFocus
            className="input"
            placeholder="My playlist"
            value={form.name}
            onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
          />
        </div>
        <div>
          <label className="mb-1.5 block text-sm font-medium">Description</label>
          <textarea
            rows={3}
            className="input resize-none"
            placeholder="Optional"
            value={form.description}
            onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
          />
        </div>
        <label className="flex cursor-pointer items-center gap-3">
          <input
            type="checkbox"
            checked={form.isPublic}
            onChange={(e) => setForm((f) => ({ ...f, isPublic: e.target.checked }))}
            className="h-4 w-4 accent-[#1DB954]"
          />
          <span className="text-sm">Public — anyone with the link can listen</span>
        </label>
      </div>
    </Modal>
  );
};

/* ----------------------------- Tab panels ----------------------------- */

const LikedSongs = () => {
  const { playSong } = usePlayerStore();
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['favorites', 'Song'],
    queryFn: () => favoriteApi.list('Song'),
  });

  const unlike = useMutation({
    mutationFn: (favId) => favoriteApi.remove(favId),
    onSuccess: () => {
      toast.success('Removed from Liked Songs');
      qc.invalidateQueries({ queryKey: ['favorites', 'Song'] });
    },
    onError: (err) => toast.error(err.message),
  });

  if (isLoading) return Array.from({ length: 6 }).map((_, i) => <RowSkeleton key={i} />);

  const songs = data?.items?.map((f) => f.item) ?? [];
  if (!songs.length) {
    return (
      <EmptyState
        icon={FiHeart}
        title="No liked songs yet"
        message="Tap the heart on any track and it'll show up here."
        action={<Link to="/browse"><Button>Find something to like</Button></Link>}
      />
    );
  }

  return (
    <>
      <div className="mb-4 flex items-center gap-4">
        <button
          onClick={() => playSong(songs[0], songs)}
          className="grid h-12 w-12 place-items-center rounded-full bg-brand text-black hover:scale-105"
          aria-label="Play liked songs"
        >
          ▶
        </button>
        <p className="text-sm text-muted">{songs.length} songs</p>
      </div>

      <div className="rounded-xl bg-card/40 p-2">
        {data.items.map((fav, i) => (
          <SongRow
            key={fav._id}
            song={fav.item}
            index={i}
            queue={songs}
            onMore={() => unlike.mutate(fav._id)}
          />
        ))}
      </div>
    </>
  );
};

const LikedCollection = ({ itemType, emptyIcon, emptyTitle, emptyMessage, render }) => {
  const { data, isLoading } = useQuery({
    queryKey: ['favorites', itemType],
    queryFn: () => favoriteApi.list(itemType),
  });

  if (isLoading) return <GridSkeleton count={6} />;

  const items = data?.items?.map((f) => f.item) ?? [];
  if (!items.length) {
    return <EmptyState icon={emptyIcon} title={emptyTitle} message={emptyMessage} />;
  }

  return <CardGrid>{items.map(render)}</CardGrid>;
};

const MyPlaylists = ({ onCreate }) => {
  const { data, isLoading } = useQuery({
    queryKey: ['playlists', 'mine'],
    queryFn: () => playlistApi.list({ mine: true, limit: 50 }),
  });

  if (isLoading) return <GridSkeleton count={6} />;

  const playlists = data?.items ?? [];

  return (
    <CardGrid>
      {/* Create tile always sits first */}
      <button
        onClick={onCreate}
        className="flex aspect-[4/5] flex-col items-center justify-center gap-3 rounded-xl
                   border-2 border-dashed border-white/15 text-muted transition-colors
                   hover:border-brand hover:text-brand"
      >
        <FiPlus size={28} />
        <span className="text-sm font-semibold">New playlist</span>
      </button>

      {playlists.map((pl) => (
        <PlaylistCard key={pl._id} playlist={pl} />
      ))}
    </CardGrid>
  );
};

const History = () => {
  const { playSong } = usePlayerStore();
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['history'],
    queryFn: () => historyApi.list(50),
  });

  const clear = useMutation({
    mutationFn: () => historyApi.clear(),
    onSuccess: () => {
      toast.success('Listening history cleared');
      qc.invalidateQueries({ queryKey: ['history'] });
    },
    onError: (err) => toast.error(err.message),
  });

  if (isLoading) return Array.from({ length: 6 }).map((_, i) => <RowSkeleton key={i} />);

  const items = data ?? [];
  if (!items.length) {
    return (
      <EmptyState
        icon={FiClock}
        title="Nothing played yet"
        message="Songs you listen to will appear here."
      />
    );
  }

  const songs = items.map((h) => h.song);

  return (
    <>
      <div className="mb-4 flex items-center justify-between">
        <p className="text-sm text-muted">{items.length} recently played</p>
        <Button variant="ghost" size="sm" loading={clear.isPending} onClick={() => clear.mutate()} className="gap-1.5">
          <FiTrash2 size={13} /> Clear history
        </Button>
      </div>

      <div className="rounded-xl bg-card/40 p-2">
        {items.map((entry, i) => (
          <div key={`${entry.song._id}-${i}`} className="relative">
            <SongRow song={entry.song} index={i} queue={songs} />
            <span className="pointer-events-none absolute right-24 top-1/2 hidden -translate-y-1/2 text-xs text-subtle lg:block">
              {timeAgo(entry.playedAt)}
            </span>
          </div>
        ))}
      </div>
    </>
  );
};

/* ------------------------------- Page -------------------------------- */

const Library = () => {
  const { tab = 'liked' } = useParams();
  const navigate = useNavigate();
  const [createOpen, setCreateOpen] = useState(false);

  const active = TABS.find((t) => t.key === tab) ? tab : 'liked';

  return (
    <div className="pt-4">
      <h1 className="mb-6 text-2xl font-bold md:text-3xl">Your Library</h1>

      <div className="mb-8 flex flex-wrap gap-2">
        {TABS.map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            onClick={() => navigate(`/library/${key}`)}
            className={`flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
              active === key ? 'bg-brand text-black' : 'bg-white/10 text-white hover:bg-white/20'
            }`}
          >
            <Icon size={14} /> {label}
          </button>
        ))}
      </div>

      {active === 'liked' && <LikedSongs />}

      {active === 'albums' && (
        <LikedCollection
          itemType="Album"
          emptyIcon={FiDisc}
          emptyTitle="No saved albums"
          emptyMessage="Albums you save will live here."
          render={(album) => <AlbumCard key={album._id} album={album} />}
        />
      )}

      {active === 'artists' && (
        <LikedCollection
          itemType="Artist"
          emptyIcon={FiMic}
          emptyTitle="No followed artists"
          emptyMessage="Follow artists to keep up with their releases."
          render={(artist) => <ArtistCard key={artist._id} artist={artist} />}
        />
      )}

      {active === 'playlists' && <MyPlaylists onCreate={() => setCreateOpen(true)} />}

      {active === 'history' && <History />}

      <CreatePlaylistModal open={createOpen} onClose={() => setCreateOpen(false)} />
    </div>
  );
};

export default Library;
