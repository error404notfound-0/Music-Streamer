import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { FiTrash2, FiShield, FiStar, FiUser } from 'react-icons/fi';
import { adminApi } from '../../services/endpoints';
import { AdminHeader, DataTable, Pagination } from '../../components/admin';
import { ConfirmModal } from '../../components/ui';
import { useAuthStore } from '../../store/authStore';
import { toast } from '../../store/toastStore';
import { useDebounce } from '../../hooks';
import { formatDate } from '../../utils/format';

const FILTERS = [
  { key: '', label: 'All' },
  { key: 'admin', label: 'Admins' },
  { key: 'premium', label: 'Premium' },
];

const ManageUsers = () => {
  const qc = useQueryClient();
  const { user: me } = useAuthStore();

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('');
  const [deleting, setDeleting] = useState(null);

  const debounced = useDebounce(search, 350);

  const { data, isLoading } = useQuery({
    queryKey: ['admin', 'users', page, debounced, filter],
    queryFn: () =>
      adminApi.users({
        page,
        limit: 10,
        q: debounced || undefined,
        role: filter === 'admin' ? 'admin' : undefined,
        premium: filter === 'premium' ? 'true' : undefined,
      }),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, patch }) => adminApi.updateUser(id, patch),
    onSuccess: () => {
      toast.success('User updated');
      qc.invalidateQueries({ queryKey: ['admin', 'users'] });
      qc.invalidateQueries({ queryKey: ['admin', 'stats'] });
    },
    onError: (err) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => adminApi.deleteUser(id),
    onSuccess: () => {
      toast.success('User deleted');
      qc.invalidateQueries({ queryKey: ['admin', 'users'] });
      qc.invalidateQueries({ queryKey: ['admin', 'stats'] });
      setDeleting(null);
    },
    onError: (err) => toast.error(err.message),
  });

  const columns = [
    {
      key: 'name',
      label: 'User',
      render: (u) => (
        <div className="flex items-center gap-3">
          {u.avatar ? (
            <img src={u.avatar} alt="" className="h-9 w-9 rounded-full object-cover" />
          ) : (
            <span className="grid h-9 w-9 place-items-center rounded-full bg-brand text-sm font-bold text-black">
              {u.name?.[0]?.toUpperCase()}
            </span>
          )}
          <div className="min-w-0">
            <p className="truncate font-medium">
              {u.name}
              {u._id === me?._id && <span className="ml-2 text-xs text-brand">(you)</span>}
            </p>
            <p className="truncate text-xs text-muted">{u.email}</p>
          </div>
        </div>
      ),
    },
    {
      key: 'provider',
      label: 'Sign-in',
      render: (u) => <span className="capitalize text-muted">{u.provider}</span>,
    },
    {
      key: 'role',
      label: 'Role',
      render: (u) => (
        // Self-demotion is blocked server-side; disable it here too.
        <select
          value={u.role}
          disabled={u._id === me?._id || updateMutation.isPending}
          onChange={(e) => updateMutation.mutate({ id: u._id, patch: { role: e.target.value } })}
          className={`rounded-full px-2.5 py-1 text-xs font-semibold disabled:opacity-50 ${
            u.role === 'admin' ? 'bg-brand/20 text-brand' : 'bg-white/10 text-muted'
          }`}
        >
          <option value="user" className="bg-elevated text-white">user</option>
          <option value="admin" className="bg-elevated text-white">admin</option>
        </select>
      ),
    },
    {
      key: 'isPremium',
      label: 'Premium',
      render: (u) => (
        <button
          onClick={() => updateMutation.mutate({ id: u._id, patch: { isPremium: !u.isPremium } })}
          disabled={updateMutation.isPending}
          aria-label={u.isPremium ? 'Revoke premium' : 'Grant premium'}
          className={`rounded-full px-2.5 py-1 text-xs font-semibold transition-colors ${
            u.isPremium ? 'bg-brand/20 text-brand' : 'bg-white/10 text-subtle hover:text-white'
          }`}
        >
          {u.isPremium ? 'Premium' : 'Free'}
        </button>
      ),
    },
    { key: 'createdAt', label: 'Joined', render: (u) => <span className="text-muted">{formatDate(u.createdAt)}</span> },
    {
      key: 'actions',
      label: '',
      className: 'text-right',
      render: (u) => (
        <button
          onClick={() => setDeleting(u)}
          disabled={u._id === me?._id}
          aria-label={`Delete ${u.name}`}
          className="p-2 text-muted hover:text-red-400 disabled:opacity-30 disabled:hover:text-muted"
        >
          <FiTrash2 size={15} />
        </button>
      ),
    },
  ];

  return (
    <div>
      <AdminHeader
        title="Users"
        subtitle="Manage roles, entitlements and accounts."
        search={search}
        onSearch={(v) => { setSearch(v); setPage(1); }}
      />

      <div className="mb-4 flex gap-2">
        {FILTERS.map((f) => (
          <button
            key={f.key}
            onClick={() => { setFilter(f.key); setPage(1); }}
            className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
              filter === f.key ? 'bg-brand text-black' : 'bg-white/10 text-muted hover:text-white'
            }`}
          >
            {f.key === 'admin' && <FiShield size={12} />}
            {f.key === 'premium' && <FiStar size={12} />}
            {f.key === '' && <FiUser size={12} />}
            {f.label}
          </button>
        ))}
      </div>

      <DataTable columns={columns} rows={data?.items} loading={isLoading} empty="No users match this filter." />
      <Pagination meta={data?.meta} page={page} onPage={setPage} />

      <ConfirmModal
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={() => deleteMutation.mutate(deleting._id)}
        loading={deleteMutation.isPending}
        title="Delete user?"
        message={`"${deleting?.name}" will be permanently deleted along with their playlists, favourites and history.`}
      />
    </div>
  );
};

export default ManageUsers;
