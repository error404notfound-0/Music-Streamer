import { useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { FiPlay, FiHeart, FiTrash2, FiEdit2, FiShare2, FiPlus, FiSearch, FiMusic } from 'react-icons/fi';
import { playlistApi, searchApi } from '../services/endpoints';
import { SongRow } from '../components/cards';
import { Button, Modal, ConfirmModal, Skeleton, RowSkeleton, EmptyState } from '../components/ui';
import { usePlayerStore } from '../store/playerStore';
import { toast } from '../store/toastStore';
import { useDebounce } from '../hooks';
import { formatDuration, coverFallback } from '../utils/format';

/** Search-and-add dialog for putting songs into the playlist. */
const AddSongsModal = ({ open, onClose, playlistId, existingIds }) => {
  const [query, setQuery] = useState('');
  const debounced = useDebounce(query, 350);
  const qc = useQueryClient();

  const { data } = useQuery({
    queryKey: ['search', debounced, 'songs'],
    queryFn: () => searchApi.search(debounced, 'songs'),
    enabled: debounced.trim().length > 0,
  });

  const addMutation = useMutation({
    mutationFn: (songId) => playlistApi.addSong(playlistId, songId),
    onSuccess: () => {
      toast.success('Added to playlist');
      qc.invalidateQueries({ queryKey: ['playlist', playlistId] });
    },
    onError: (err) => toast.error(err.message),
  });

  return (
    <Modal open={open} onClose={onClose} title="Add songs" size="lg">
      <div className="relative mb-4">
        <FiSearch className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-subtle" size={16} />
        <input
          autoFocus
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search for songs to add"
          className="input pl-10"
        />
      </div>

      <div className="space-y-1">
        {data?.songs?.map((song) => {
          const already = existingIds.includes(song._id);
          return (
            <div key={song._id} className="flex items-center gap-3 rounded-lg p-2 hover:bg-white/5">
              <img src={song.cover || coverFallback(song.title)} alt="" className="h-10 w-10 rounded object-cover" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm">{song.title}</p>
                <p className="truncate text-xs text-muted">{song.artist?.name}</p>
              </div>
              <Button
                size="sm"
                variant={already ? 'subtle' : 'ghost'}
                disabled={already || addMutation.isPending}
                onClick={() => addMutation.mutate(song._id)}
              >
                {already ? 'Added' : 'Add'}
              </Button>
            </div>
          );
        })}

        {debounced && data?.songs?.length === 0 && (
          <p className="py-8 text-center text-sm text-subtle">No songs match “{debounced}”.</p>
        )}
        {!debounced && (
          <p className="py-8 text-center text-sm text-subtle">Start typing to find songs.</p>
        )}
      </div>
    </Modal>
  );
};

/** Rename / describe / visibility dialog. */
const EditModal = ({ open, onClose, playlist }) => {
  const qc = useQueryClient();
  const [form, setForm] = useState({
    name: playlist.name,
    description: playlist.description || '',
    isPublic: playlist.isPublic,
  });

  const mutation = useMutation({
    mutationFn: () => playlistApi.update(playlist._id, form),
    onSuccess: () => {
      toast.success('Playlist updated');
      qc.invalidateQueries({ queryKey: ['playlist', playlist._id] });
      qc.invalidateQueries({ queryKey: ['playlists', 'mine'] });
      onClose();
    },
    onError: (err) => toast.error(err.message),
  });

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Edit playlist"
      footer={
        <>
          <Button variant="ghost" size="sm" onClick={onClose}>Cancel</Button>
          <Button size="sm" loading={mutation.isPending} onClick={() => mutation.mutate()}>Save</Button>
        </>
      }
    >
      <div className="space-y-4">
        <div>
          <label className="mb-1.5 block text-sm font-medium">Name</label>
          <input
            className="input"
            value={form.name}
            onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
          />
        </div>
        <div>
          <label className="mb-1.5 block text-sm font-medium">Description</label>
          <textarea
            rows={3}
            className="input resize-none"
            placeholder="Add an optional description"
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

const PlaylistPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { playSong } = usePlayerStore();

  const [addOpen, setAddOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  const { data: playlist, isLoading } = useQuery({
    queryKey: ['playlist', id],
    queryFn: () => playlistApi.get(id),
  });

  const likeMutation = useMutation({
    mutationFn: () => playlistApi.like(id),
    onSuccess: (res) => {
      toast.success(res.isLiked ? 'Added to your library' : 'Removed from your library');
      qc.invalidateQueries({ queryKey: ['playlist', id] });
    },
    onError: (err) => toast.error(err.message),
  });

  const removeSongMutation = useMutation({
    mutationFn: (songId) => playlistApi.removeSong(id, songId),
    onSuccess: () => {
      toast.success('Removed from playlist');
      qc.invalidateQueries({ queryKey: ['playlist', id] });
    },
    onError: (err) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: () => playlistApi.remove(id),
    onSuccess: () => {
      toast.success('Playlist deleted');
      qc.invalidateQueries({ queryKey: ['playlists'] });
      navigate('/library/playlists');
    },
    onError: (err) => toast.error(err.message),
  });

  const share = async () => {
    const url = window.location.href;
    try {
      // Native share sheet on mobile, clipboard elsewhere.
      if (navigator.share) await navigator.share({ title: playlist.name, url });
      else {
        await navigator.clipboard.writeText(url);
        toast.success('Link copied to clipboard');
      }
    } catch {
      /* user dismissed the share sheet */
    }
  };

  if (isLoading) {
    return (
      <div className="pt-6">
        <div className="mb-8 flex flex-col gap-6 md:flex-row">
          <Skeleton className="h-56 w-56 rounded-lg" />
          <div className="flex-1 space-y-3 pt-8">
            <Skeleton className="h-12 w-2/3" />
            <Skeleton className="h-4 w-1/3" />
          </div>
        </div>
        {Array.from({ length: 5 }).map((_, i) => <RowSkeleton key={i} />)}
      </div>
    );
  }

  if (!playlist) return null;

  const cover = playlist.cover || coverFallback(playlist.name);
  const songs = playlist.songs || [];
  const canEdit = playlist.isOwner;

  return (
    <div>
      {/* ---------- Header ---------- */}
      <div className="relative -mx-4 mb-6 px-4 pb-6 pt-8 md:-mx-6 md:px-6">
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
            alt={playlist.name}
            className="h-48 w-48 rounded-lg object-cover shadow-2xl shadow-black/50 md:h-56 md:w-56"
          />
          <div className="min-w-0 flex-1">
            <p className="mb-2 text-xs font-bold uppercase tracking-wider">
              {playlist.isPublic ? 'Public playlist' : 'Private playlist'}
            </p>
            <h1 className="mb-3 text-3xl font-extrabold tracking-tight md:text-5xl lg:text-6xl">
              {playlist.name}
            </h1>
            {playlist.description && <p className="mb-3 text-sm text-muted">{playlist.description}</p>}
            <p className="text-sm text-muted">
              <span className="font-semibold text-white">{playlist.owner?.name}</span>
              {playlist.likeCount > 0 && <> · {playlist.likeCount} likes</>}
              {songs.length > 0 && <> · {songs.length} songs, {formatDuration(playlist.totalDuration)}</>}
            </p>
          </div>
        </motion.div>
      </div>

      {/* ---------- Actions ---------- */}
      <div className="mb-6 flex flex-wrap items-center gap-4">
        <button
          onClick={() => songs.length && playSong(songs[0], songs)}
          disabled={!songs.length}
          aria-label="Play playlist"
          className="grid h-14 w-14 place-items-center rounded-full bg-brand text-black
                     transition-transform hover:scale-105 active:scale-95 disabled:opacity-40"
        >
          <FiPlay size={24} fill="currentColor" className="ml-1" />
        </button>

        {!playlist.isOwner && (
          <button
            onClick={() => likeMutation.mutate()}
            aria-label="Like playlist"
            className={playlist.isLiked ? 'text-brand' : 'text-muted hover:text-white'}
          >
            <FiHeart size={26} fill={playlist.isLiked ? 'currentColor' : 'none'} />
          </button>
        )}

        <button onClick={share} aria-label="Share" className="text-muted hover:text-white">
          <FiShare2 size={22} />
        </button>

        {canEdit && (
          <>
            <Button size="sm" variant="ghost" onClick={() => setAddOpen(true)} className="gap-1.5">
              <FiPlus size={14} /> Add songs
            </Button>
            <button onClick={() => setEditOpen(true)} aria-label="Edit playlist" className="text-muted hover:text-white">
              <FiEdit2 size={20} />
            </button>
            <button onClick={() => setDeleteOpen(true)} aria-label="Delete playlist" className="text-muted hover:text-red-400">
              <FiTrash2 size={20} />
            </button>
          </>
        )}
      </div>

      {/* ---------- Songs ---------- */}
      {songs.length ? (
        <div className="rounded-xl bg-card/40 p-2">
          {songs.map((song, i) => (
            <SongRow
              key={song._id}
              song={song}
              index={i}
              queue={songs}
              onMore={canEdit ? (s) => removeSongMutation.mutate(s._id) : undefined}
            />
          ))}
        </div>
      ) : (
        <EmptyState
          icon={FiMusic}
          title="This playlist is empty"
          message={canEdit ? 'Search for songs and add them to get started.' : 'The owner has not added any songs yet.'}
          action={canEdit ? <Button onClick={() => setAddOpen(true)}>Add songs</Button> : null}
        />
      )}

      {/* ---------- Dialogs ---------- */}
      {canEdit && (
        <>
          <AddSongsModal
            open={addOpen}
            onClose={() => setAddOpen(false)}
            playlistId={id}
            existingIds={songs.map((s) => s._id)}
          />
          {editOpen && <EditModal open={editOpen} onClose={() => setEditOpen(false)} playlist={playlist} />}
          <ConfirmModal
            open={deleteOpen}
            onClose={() => setDeleteOpen(false)}
            onConfirm={() => deleteMutation.mutate()}
            loading={deleteMutation.isPending}
            title="Delete playlist?"
            message={`"${playlist.name}" will be permanently deleted. This cannot be undone.`}
          />
        </>
      )}
    </div>
  );
};

export default PlaylistPage;
