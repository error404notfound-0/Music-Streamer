import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { FiEdit2, FiTrash2 } from 'react-icons/fi';
import { HiBadgeCheck } from 'react-icons/hi';
import { artistApi, genreApi } from '../../services/endpoints';
import { AdminHeader, DataTable, Pagination, ImagePicker } from '../../components/admin';
import { Button, Modal, ConfirmModal } from '../../components/ui';
import { toast } from '../../store/toastStore';
import { useDebounce } from '../../hooks';
import { formatCount, coverFallback } from '../../utils/format';

const ArtistForm = ({ open, onClose, editing }) => {
  const qc = useQueryClient();
  const isEdit = Boolean(editing);

  const [form, setForm] = useState(() => ({
    name: editing?.name ?? '',
    bio: editing?.bio ?? '',
    verified: editing?.verified ?? false,
    genres: editing?.genres?.map((g) => g._id ?? g) ?? [],
  }));
  const [image, setImage] = useState(null);
  const [preview, setPreview] = useState(editing?.image ?? '');

  const genres = useQuery({ queryKey: ['genres'], queryFn: genreApi.list });

  const onImagePicked = (file) => {
    setImage(file);
    setPreview(file ? URL.createObjectURL(file) : editing?.image ?? '');
  };

  const mutation = useMutation({
    mutationFn: () => {
      const fd = new FormData();
      fd.append('name', form.name);
      fd.append('bio', form.bio);
      fd.append('verified', form.verified);
      // Sent as JSON so the server's parseArray can restore the array.
      fd.append('genres', JSON.stringify(form.genres));
      if (image) fd.append('image', image);
      return isEdit ? artistApi.update(editing._id, fd) : artistApi.create(fd);
    },
    onSuccess: () => {
      toast.success(isEdit ? 'Artist updated' : 'Artist created');
      qc.invalidateQueries({ queryKey: ['admin', 'artists'] });
      qc.invalidateQueries({ queryKey: ['artists'] });
      onClose();
    },
    onError: (err) => toast.error(err.message),
  });

  const toggleGenre = (id) =>
    setForm((f) => ({
      ...f,
      genres: f.genres.includes(id) ? f.genres.filter((g) => g !== id) : [...f.genres, id],
    }));

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEdit ? 'Edit artist' : 'Add artist'}
      footer={
        <>
          <Button variant="ghost" size="sm" onClick={onClose}>Cancel</Button>
          <Button size="sm" loading={mutation.isPending} disabled={!form.name.trim()} onClick={() => mutation.mutate()}>
            {isEdit ? 'Save changes' : 'Create'}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <ImagePicker label="Artist image" preview={preview} onChange={onImagePicked} />

        <div>
          <label className="mb-1.5 block text-sm font-medium">Name *</label>
          <input
            className="input"
            value={form.name}
            onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
          />
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-medium">Bio</label>
          <textarea
            rows={4}
            maxLength={2000}
            className="input resize-none"
            value={form.bio}
            onChange={(e) => setForm((f) => ({ ...f, bio: e.target.value }))}
          />
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-medium">Genres</label>
          <div className="flex flex-wrap gap-2">
            {genres.data?.map((g) => (
              <button
                key={g._id}
                type="button"
                onClick={() => toggleGenre(g._id)}
                className={`rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
                  form.genres.includes(g._id) ? 'bg-brand text-black' : 'bg-white/10 text-muted hover:text-white'
                }`}
              >
                {g.name}
              </button>
            ))}
          </div>
        </div>

        <label className="flex cursor-pointer items-center gap-3">
          <input
            type="checkbox"
            checked={form.verified}
            onChange={(e) => setForm((f) => ({ ...f, verified: e.target.checked }))}
            className="h-4 w-4 accent-[#1DB954]"
          />
          <span className="text-sm">Verified artist</span>
        </label>
      </div>
    </Modal>
  );
};

const ManageArtists = () => {
  const qc = useQueryClient();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);

  const debounced = useDebounce(search, 350);

  const { data, isLoading } = useQuery({
    queryKey: ['admin', 'artists', page],
    queryFn: () => artistApi.list({ page, limit: 10 }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => artistApi.remove(id),
    onSuccess: () => {
      toast.success('Artist deleted');
      qc.invalidateQueries({ queryKey: ['admin', 'artists'] });
      setDeleting(null);
    },
    // The API refuses to delete an artist that still has songs — surface that.
    onError: (err) => toast.error(err.message),
  });

  const rows = (data?.items ?? []).filter((a) =>
    debounced ? a.name.toLowerCase().includes(debounced.toLowerCase()) : true
  );

  const columns = [
    {
      key: 'name',
      label: 'Artist',
      render: (a) => (
        <div className="flex items-center gap-3">
          <img src={a.image || coverFallback(a.name)} alt="" className="h-10 w-10 rounded-full object-cover" />
          <span className="flex items-center gap-1 font-medium">
            {a.name}
            {a.verified && <HiBadgeCheck className="text-brand" size={14} />}
          </span>
        </div>
      ),
    },
    {
      key: 'genres',
      label: 'Genres',
      render: (a) => (
        <span className="text-muted">{a.genres?.map((g) => g.name).join(', ') || '—'}</span>
      ),
    },
    { key: 'monthlyListeners', label: 'Listeners', render: (a) => <span className="text-muted">{formatCount(a.monthlyListeners)}</span> },
    { key: 'followerCount', label: 'Followers', render: (a) => <span className="text-muted">{formatCount(a.followerCount ?? 0)}</span> },
    {
      key: 'actions',
      label: '',
      className: 'text-right',
      render: (a) => (
        <div className="flex justify-end gap-1">
          <button onClick={() => { setEditing(a); setFormOpen(true); }} aria-label={`Edit ${a.name}`} className="p-2 text-muted hover:text-white">
            <FiEdit2 size={15} />
          </button>
          <button onClick={() => setDeleting(a)} aria-label={`Delete ${a.name}`} className="p-2 text-muted hover:text-red-400">
            <FiTrash2 size={15} />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div>
      <AdminHeader
        title="Artists"
        subtitle="Create and manage artist profiles."
        search={search}
        onSearch={setSearch}
        onAdd={() => { setEditing(null); setFormOpen(true); }}
        addLabel="Add artist"
      />

      <DataTable columns={columns} rows={rows} loading={isLoading} empty="No artists yet." />
      <Pagination meta={data?.meta} page={page} onPage={setPage} />

      {formOpen && (
        <ArtistForm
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
        title="Delete artist?"
        message={`"${deleting?.name}" and their albums will be removed. This fails if they still have songs — delete those first.`}
      />
    </div>
  );
};

export default ManageArtists;
