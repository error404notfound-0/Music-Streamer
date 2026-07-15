import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { FiEdit2, FiTrash2 } from 'react-icons/fi';
import { albumApi, artistApi, genreApi } from '../../services/endpoints';
import { AdminHeader, DataTable, Pagination, ImagePicker } from '../../components/admin';
import { Button, Modal, ConfirmModal } from '../../components/ui';
import { toast } from '../../store/toastStore';
import { useDebounce } from '../../hooks';
import { formatDate, coverFallback } from '../../utils/format';

const TYPES = ['album', 'single', 'ep', 'compilation'];

/** ISO date -> yyyy-mm-dd for <input type="date">. */
const toDateInput = (d) => (d ? new Date(d).toISOString().slice(0, 10) : '');

const AlbumForm = ({ open, onClose, editing }) => {
  const qc = useQueryClient();
  const isEdit = Boolean(editing);

  const [form, setForm] = useState(() => ({
    title: editing?.title ?? '',
    artist: editing?.artist?._id ?? '',
    genre: editing?.genre?._id ?? '',
    type: editing?.type ?? 'album',
    releaseDate: toDateInput(editing?.releaseDate) || toDateInput(Date.now()),
    description: editing?.description ?? '',
  }));
  const [cover, setCover] = useState(null);
  const [preview, setPreview] = useState(editing?.cover ?? '');

  const artists = useQuery({ queryKey: ['artists', 'all'], queryFn: () => artistApi.list({ limit: 100 }) });
  const genres = useQuery({ queryKey: ['genres'], queryFn: genreApi.list });

  const set = (patch) => setForm((f) => ({ ...f, ...patch }));

  const onCoverPicked = (file) => {
    setCover(file);
    setPreview(file ? URL.createObjectURL(file) : editing?.cover ?? '');
  };

  const mutation = useMutation({
    mutationFn: () => {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => v !== '' && fd.append(k, v));
      if (cover) fd.append('cover', cover);
      return isEdit ? albumApi.update(editing._id, fd) : albumApi.create(fd);
    },
    onSuccess: () => {
      toast.success(isEdit ? 'Album updated' : 'Album created');
      qc.invalidateQueries({ queryKey: ['admin', 'albums'] });
      qc.invalidateQueries({ queryKey: ['albums'] });
      onClose();
    },
    onError: (err) => toast.error(err.message),
  });

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEdit ? 'Edit album' : 'Add album'}
      footer={
        <>
          <Button variant="ghost" size="sm" onClick={onClose}>Cancel</Button>
          <Button
            size="sm"
            loading={mutation.isPending}
            disabled={!form.title.trim() || !form.artist}
            onClick={() => mutation.mutate()}
          >
            {isEdit ? 'Save changes' : 'Create'}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <ImagePicker label="Cover art" preview={preview} onChange={onCoverPicked} />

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
            <label className="mb-1.5 block text-sm font-medium">Genre</label>
            <select className="input" value={form.genre} onChange={(e) => set({ genre: e.target.value })}>
              <option value="" className="bg-elevated">Uncategorised</option>
              {genres.data?.map((g) => (
                <option key={g._id} value={g._id} className="bg-elevated">{g.name}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium">Type</label>
            <select className="input" value={form.type} onChange={(e) => set({ type: e.target.value })}>
              {TYPES.map((t) => (
                <option key={t} value={t} className="bg-elevated capitalize">{t}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium">Release date</label>
            <input
              type="date"
              className="input"
              value={form.releaseDate}
              onChange={(e) => set({ releaseDate: e.target.value })}
            />
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-medium">Description</label>
          <textarea
            rows={3}
            className="input resize-none"
            value={form.description}
            onChange={(e) => set({ description: e.target.value })}
          />
        </div>

        <p className="rounded-lg bg-white/5 p-3 text-xs text-subtle">
          Tracks are attached from the Songs page — pick this album when uploading a song.
        </p>
      </div>
    </Modal>
  );
};

const ManageAlbums = () => {
  const qc = useQueryClient();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);

  const debounced = useDebounce(search, 350);

  const { data, isLoading } = useQuery({
    queryKey: ['admin', 'albums', page],
    queryFn: () => albumApi.list({ page, limit: 10 }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => albumApi.remove(id),
    onSuccess: () => {
      toast.success('Album deleted');
      qc.invalidateQueries({ queryKey: ['admin', 'albums'] });
      setDeleting(null);
    },
    onError: (err) => toast.error(err.message),
  });

  const rows = (data?.items ?? []).filter((a) =>
    debounced ? a.title.toLowerCase().includes(debounced.toLowerCase()) : true
  );

  const columns = [
    {
      key: 'title',
      label: 'Album',
      render: (a) => (
        <div className="flex items-center gap-3">
          <img src={a.cover || coverFallback(a.title)} alt="" className="h-10 w-10 rounded object-cover" />
          <div className="min-w-0">
            <p className="truncate font-medium">{a.title}</p>
            <p className="truncate text-xs text-muted">{a.artist?.name}</p>
          </div>
        </div>
      ),
    },
    { key: 'type', label: 'Type', render: (a) => <span className="capitalize text-muted">{a.type}</span> },
    { key: 'genre', label: 'Genre', render: (a) => <span className="text-muted">{a.genre?.name ?? '—'}</span> },
    { key: 'releaseDate', label: 'Released', render: (a) => <span className="text-muted">{formatDate(a.releaseDate)}</span> },
    {
      key: 'actions',
      label: '',
      className: 'text-right',
      render: (a) => (
        <div className="flex justify-end gap-1">
          <button onClick={() => { setEditing(a); setFormOpen(true); }} aria-label={`Edit ${a.title}`} className="p-2 text-muted hover:text-white">
            <FiEdit2 size={15} />
          </button>
          <button onClick={() => setDeleting(a)} aria-label={`Delete ${a.title}`} className="p-2 text-muted hover:text-red-400">
            <FiTrash2 size={15} />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div>
      <AdminHeader
        title="Albums"
        subtitle="Group songs into releases."
        search={search}
        onSearch={setSearch}
        onAdd={() => { setEditing(null); setFormOpen(true); }}
        addLabel="Add album"
      />

      <DataTable columns={columns} rows={rows} loading={isLoading} empty="No albums yet." />
      <Pagination meta={data?.meta} page={page} onPage={setPage} />

      {formOpen && (
        <AlbumForm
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
        title="Delete album?"
        message={`"${deleting?.title}" will be removed. Its songs are kept — they just lose the album link.`}
      />
    </div>
  );
};

export default ManageAlbums;
