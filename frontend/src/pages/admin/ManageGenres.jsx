import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { FiEdit2, FiTrash2 } from 'react-icons/fi';
import { genreApi } from '../../services/endpoints';
import { AdminHeader, DataTable, ImagePicker } from '../../components/admin';
import { Button, Modal, ConfirmModal } from '../../components/ui';
import { toast } from '../../store/toastStore';

const PRESET_COLORS = ['#1DB954', '#8B5CF6', '#EF4444', '#F59E0B', '#3B82F6', '#06B6D4', '#EC4899', '#10B981'];

const GenreForm = ({ open, onClose, editing }) => {
  const qc = useQueryClient();
  const isEdit = Boolean(editing);

  const [form, setForm] = useState(() => ({
    name: editing?.name ?? '',
    description: editing?.description ?? '',
    color: editing?.color ?? '#1DB954',
  }));
  const [image, setImage] = useState(null);
  const [preview, setPreview] = useState(editing?.image ?? '');

  const set = (patch) => setForm((f) => ({ ...f, ...patch }));

  const onImagePicked = (file) => {
    setImage(file);
    setPreview(file ? URL.createObjectURL(file) : editing?.image ?? '');
  };

  const mutation = useMutation({
    mutationFn: () => {
      // Update is JSON (no image field on the PUT route); create is multipart.
      if (isEdit) return genreApi.update(editing._id, form);

      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => fd.append(k, v));
      if (image) fd.append('image', image);
      return genreApi.create(fd);
    },
    onSuccess: () => {
      toast.success(isEdit ? 'Genre updated' : 'Genre created');
      qc.invalidateQueries({ queryKey: ['genres'] });
      onClose();
    },
    onError: (err) => toast.error(err.message),
  });

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEdit ? 'Edit genre' : 'Add genre'}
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
        {!isEdit && <ImagePicker label="Tile image" preview={preview} onChange={onImagePicked} />}

        <div>
          <label className="mb-1.5 block text-sm font-medium">Name *</label>
          <input className="input" value={form.name} onChange={(e) => set({ name: e.target.value })} />
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-medium">Description</label>
          <textarea
            rows={2}
            className="input resize-none"
            value={form.description}
            onChange={(e) => set({ description: e.target.value })}
          />
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-medium">Tile colour</label>
          <div className="mb-3 flex flex-wrap gap-2">
            {PRESET_COLORS.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => set({ color: c })}
                aria-label={`Use colour ${c}`}
                style={{ background: c }}
                className={`h-8 w-8 rounded-full transition-transform ${
                  form.color === c ? 'scale-110 ring-2 ring-white' : 'hover:scale-105'
                }`}
              />
            ))}
          </div>

          <div className="flex items-center gap-3">
            <input
              type="color"
              value={form.color}
              onChange={(e) => set({ color: e.target.value })}
              aria-label="Custom colour"
              className="h-9 w-14 cursor-pointer rounded border border-white/10 bg-transparent"
            />
            <input
              className="input flex-1 font-mono text-xs"
              value={form.color}
              onChange={(e) => set({ color: e.target.value })}
            />
          </div>
        </div>

        {/* Live preview of the Browse tile */}
        <div>
          <p className="mb-1.5 text-sm font-medium">Preview</p>
          <div
            className="relative aspect-[16/10] max-w-[200px] overflow-hidden rounded-xl p-4"
            style={{ background: `linear-gradient(135deg, ${form.color} 0%, ${form.color}55 100%)` }}
          >
            <h3 className="font-bold drop-shadow">{form.name || 'Genre name'}</h3>
          </div>
        </div>
      </div>
    </Modal>
  );
};

const ManageGenres = () => {
  const qc = useQueryClient();
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);

  const { data, isLoading } = useQuery({ queryKey: ['genres'], queryFn: genreApi.list });

  const deleteMutation = useMutation({
    mutationFn: (id) => genreApi.remove(id),
    onSuccess: () => {
      toast.success('Genre deleted');
      qc.invalidateQueries({ queryKey: ['genres'] });
      setDeleting(null);
    },
    // Refused when songs still reference the genre.
    onError: (err) => toast.error(err.message),
  });

  const columns = [
    {
      key: 'name',
      label: 'Genre',
      render: (g) => (
        <div className="flex items-center gap-3">
          <span className="h-8 w-8 shrink-0 rounded-lg" style={{ background: g.color }} />
          <span className="font-medium">{g.name}</span>
        </div>
      ),
    },
    { key: 'description', label: 'Description', render: (g) => <span className="text-muted">{g.description || '—'}</span> },
    { key: 'songCount', label: 'Songs', render: (g) => <span className="text-muted">{g.songCount}</span> },
    { key: 'color', label: 'Colour', render: (g) => <span className="font-mono text-xs text-subtle">{g.color}</span> },
    {
      key: 'actions',
      label: '',
      className: 'text-right',
      render: (g) => (
        <div className="flex justify-end gap-1">
          <button onClick={() => { setEditing(g); setFormOpen(true); }} aria-label={`Edit ${g.name}`} className="p-2 text-muted hover:text-white">
            <FiEdit2 size={15} />
          </button>
          <button onClick={() => setDeleting(g)} aria-label={`Delete ${g.name}`} className="p-2 text-muted hover:text-red-400">
            <FiTrash2 size={15} />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div>
      <AdminHeader
        title="Genres"
        subtitle="Categories used across Browse and search."
        onAdd={() => { setEditing(null); setFormOpen(true); }}
        addLabel="Add genre"
      />

      <DataTable columns={columns} rows={data} loading={isLoading} empty="No genres yet." />

      {formOpen && (
        <GenreForm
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
        title="Delete genre?"
        message={`"${deleting?.name}" will be removed. This fails if songs still use it.`}
      />
    </div>
  );
};

export default ManageGenres;
