import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { FiEdit2, FiTrash2, FiUploadCloud, FiMusic } from 'react-icons/fi';
import { songApi, artistApi, albumApi, genreApi } from '../../services/endpoints';
import { AdminHeader, DataTable, Pagination, ImagePicker } from '../../components/admin';
import { Button, Modal, ConfirmModal } from '../../components/ui';
import { toast } from '../../store/toastStore';
import { useDebounce } from '../../hooks';
import { formatTime, formatCount, coverFallback } from '../../utils/format';

const EMPTY = {
  title: '', artist: '', album: '', genre: '',
  duration: '', isPremium: false, lyrics: '',
};

/**
 * Read an audio file's duration in the browser so the admin doesn't have to
 * type it. The API requires `duration`, and this keeps it accurate.
 */
const readDuration = (file) =>
  new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const audio = new Audio(url);
    audio.addEventListener('loadedmetadata', () => {
      URL.revokeObjectURL(url);
      resolve(Math.round(audio.duration) || 0);
    });
    // Corrupt/unsupported file — let the admin enter it manually.
    audio.addEventListener('error', () => {
      URL.revokeObjectURL(url);
      resolve(0);
    });
  });

const SongForm = ({ open, onClose, editing }) => {
  const qc = useQueryClient();
  const isEdit = Boolean(editing);

  const [form, setForm] = useState(() =>
    editing
      ? {
          title: editing.title,
          artist: editing.artist?._id ?? '',
          album: editing.album?._id ?? '',
          genre: editing.genre?._id ?? '',
          duration: editing.duration,
          isPremium: editing.isPremium,
          lyrics: (editing.lyrics ?? [])
            .map((l) => `[${String(Math.floor(l.time / 60)).padStart(2, '0')}:${String(Math.floor(l.time % 60)).padStart(2, '0')}] ${l.text}`)
            .join('\n'),
        }
      : EMPTY
  );
  const [audioFile, setAudioFile] = useState(null);
  const [coverFile, setCoverFile] = useState(null);
  const [coverPreview, setCoverPreview] = useState(editing?.cover ?? '');

  const artists = useQuery({ queryKey: ['artists', 'all'], queryFn: () => artistApi.list({ limit: 100 }) });
  const albums = useQuery({ queryKey: ['albums', 'all'], queryFn: () => albumApi.list({ limit: 100 }) });
  const genres = useQuery({ queryKey: ['genres'], queryFn: genreApi.list });

  const set = (patch) => setForm((f) => ({ ...f, ...patch }));

  const onAudioPicked = async (file) => {
    if (!file) return;
    setAudioFile(file);
    const duration = await readDuration(file);
    if (duration) set({ duration });
    // Prefill the title from the filename if it's still blank.
    if (!form.title) set({ title: file.name.replace(/\.[^.]+$/, '') });
  };

  const onCoverPicked = (file) => {
    setCoverFile(file);
    setCoverPreview(file ? URL.createObjectURL(file) : editing?.cover ?? '');
  };

  const mutation = useMutation({
    mutationFn: () => {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => {
        if (v !== '' && v !== null && v !== undefined) fd.append(k, v);
      });
      if (audioFile) fd.append('audio', audioFile);
      if (coverFile) fd.append('cover', coverFile);
      return isEdit ? songApi.update(editing._id, fd) : songApi.create(fd);
    },
    onSuccess: () => {
      toast.success(isEdit ? 'Song updated' : 'Song uploaded');
      qc.invalidateQueries({ queryKey: ['admin', 'songs'] });
      qc.invalidateQueries({ queryKey: ['admin', 'stats'] });
      onClose();
    },
    onError: (err) => toast.error(err.message),
  });

  const canSubmit = form.title && form.artist && form.duration && (isEdit || audioFile);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEdit ? 'Edit song' : 'Upload song'}
      size="lg"
      footer={
        <>
          <Button variant="ghost" size="sm" onClick={onClose}>Cancel</Button>
          <Button size="sm" loading={mutation.isPending} disabled={!canSubmit} onClick={() => mutation.mutate()}>
            {isEdit ? 'Save changes' : 'Upload'}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        {/* Audio */}
        {!isEdit && (
          <div>
            <label className="mb-1.5 block text-sm font-medium">Audio file *</label>
            <label className="flex cursor-pointer flex-col items-center gap-2 rounded-xl border-2 border-dashed border-white/15 p-6 transition-colors hover:border-brand">
              <FiUploadCloud size={26} className={audioFile ? 'text-brand' : 'text-subtle'} />
              <span className="text-sm font-medium">
                {audioFile ? audioFile.name : 'Choose an MP3, WAV, OGG or M4A'}
              </span>
              <span className="text-xs text-subtle">Max 20 MB</span>
              <input
                type="file"
                accept="audio/*"
                hidden
                onChange={(e) => onAudioPicked(e.target.files?.[0])}
              />
            </label>
          </div>
        )}

        <ImagePicker
          label="Cover image"
          preview={coverPreview}
          onChange={onCoverPicked}
          hint="Square art looks best. Optional."
        />

        <div>
          <label className="mb-1.5 block text-sm font-medium">Title *</label>
          <input className="input" value={form.title} onChange={(e) => set({ title: e.target.value })} />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-sm font-medium">Artist *</label>
            <select className="input" value={form.artist} onChange={(e) => set({ artist: e.target.value })}>
              <option value="" className="bg-elevated">Select an artist</option>
              {artists.data?.items?.map((a) => (
                <option key={a._id} value={a._id} className="bg-elevated">{a.name}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium">Album</label>
            <select className="input" value={form.album} onChange={(e) => set({ album: e.target.value })}>
              <option value="" className="bg-elevated">No album (single)</option>
              {albums.data?.items?.map((a) => (
                <option key={a._id} value={a._id} className="bg-elevated">{a.title}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium">Genre</label>
            <select className="input" value={form.genre} onChange={(e) => set({ genre: e.target.value })}>
              <option value="" className="bg-elevated">Uncategorised</option>
              {genres.data?.map((g) => (
                <option key={g._id} value={g._id} className="bg-elevated">{g.name}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium">Duration (seconds) *</label>
            <input
              type="number"
              className="input"
              value={form.duration}
              onChange={(e) => set({ duration: e.target.value })}
            />
            <p className="mt-1 text-xs text-subtle">Detected automatically from the audio file.</p>
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-medium">Lyrics</label>
          <textarea
            rows={5}
            className="input resize-none font-mono text-xs"
            placeholder={'[00:12] First line\n[00:24] Second line'}
            value={form.lyrics}
            onChange={(e) => set({ lyrics: e.target.value })}
          />
          <p className="mt-1 text-xs text-subtle">
            Use LRC timestamps so lyrics follow the track. Plain lines work too.
          </p>
        </div>

        <label className="flex cursor-pointer items-center gap-3">
          <input
            type="checkbox"
            checked={form.isPremium}
            onChange={(e) => set({ isPremium: e.target.checked })}
            className="h-4 w-4 accent-[#1DB954]"
          />
          <span className="text-sm">Premium only — free users can't stream this</span>
        </label>
      </div>
    </Modal>
  );
};

const ManageSongs = () => {
  const qc = useQueryClient();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);

  const debounced = useDebounce(search, 350);

  const { data, isLoading } = useQuery({
    queryKey: ['admin', 'songs', page],
    queryFn: () => songApi.list({ page, limit: 10, sort: 'newest' }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => songApi.remove(id),
    onSuccess: () => {
      toast.success('Song deleted');
      qc.invalidateQueries({ queryKey: ['admin', 'songs'] });
      qc.invalidateQueries({ queryKey: ['admin', 'stats'] });
      setDeleting(null);
    },
    onError: (err) => toast.error(err.message),
  });

  // Client-side filter: the songs list endpoint has no ?q= param.
  const rows = (data?.items ?? []).filter((s) =>
    debounced ? s.title.toLowerCase().includes(debounced.toLowerCase()) : true
  );

  const columns = [
    {
      key: 'title',
      label: 'Song',
      render: (s) => (
        <div className="flex items-center gap-3">
          <img src={s.cover || coverFallback(s.title)} alt="" className="h-10 w-10 rounded object-cover" />
          <div className="min-w-0">
            <p className="truncate font-medium">{s.title}</p>
            <p className="truncate text-xs text-muted">{s.artist?.name}</p>
          </div>
        </div>
      ),
    },
    { key: 'album', label: 'Album', render: (s) => <span className="text-muted">{s.album?.title ?? '—'}</span> },
    { key: 'genre', label: 'Genre', render: (s) => <span className="text-muted">{s.genre?.name ?? '—'}</span> },
    { key: 'duration', label: 'Length', render: (s) => <span className="tabular-nums text-muted">{formatTime(s.duration)}</span> },
    { key: 'plays', label: 'Plays', render: (s) => <span className="text-muted">{formatCount(s.plays)}</span> },
    {
      key: 'isPremium',
      label: 'Access',
      render: (s) =>
        s.isPremium ? (
          <span className="rounded-full bg-brand/20 px-2 py-0.5 text-[10px] font-bold text-brand">PREMIUM</span>
        ) : (
          <span className="text-xs text-subtle">Free</span>
        ),
    },
    {
      key: 'actions',
      label: '',
      className: 'text-right',
      render: (s) => (
        <div className="flex justify-end gap-1">
          <button
            onClick={() => { setEditing(s); setFormOpen(true); }}
            aria-label={`Edit ${s.title}`}
            className="p-2 text-muted hover:text-white"
          >
            <FiEdit2 size={15} />
          </button>
          <button
            onClick={() => setDeleting(s)}
            aria-label={`Delete ${s.title}`}
            className="p-2 text-muted hover:text-red-400"
          >
            <FiTrash2 size={15} />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div>
      <AdminHeader
        title="Songs"
        subtitle="Upload and manage your catalogue."
        search={search}
        onSearch={setSearch}
        onAdd={() => { setEditing(null); setFormOpen(true); }}
        addLabel="Upload song"
      />

      <DataTable
        columns={columns}
        rows={rows}
        loading={isLoading}
        empty="No songs uploaded yet. Click “Upload song” to add your first track."
      />
      <Pagination meta={data?.meta} page={page} onPage={setPage} />

      {formOpen && (
        <SongForm
          key={editing?._id ?? 'new'}
          open={formOpen}
          editing={editing}
          onClose={() => { setFormOpen(false); setEditing(null); }}
        />
      )}

      <ConfirmModal
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={() => deleteMutation.mutate(deleting._id)}
        loading={deleteMutation.isPending}
        title="Delete song?"
        message={`"${deleting?.title}" and its audio file will be permanently removed, along with its play history and playlist entries.`}
      />
    </div>
  );
};

export default ManageSongs;
