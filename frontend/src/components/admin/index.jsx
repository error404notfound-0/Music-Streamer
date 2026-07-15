import { FiSearch, FiPlus, FiChevronLeft, FiChevronRight, FiInbox } from 'react-icons/fi';
import { Button, Skeleton } from '../ui';

/** Page title + search + primary action, shared by every admin resource page. */
export const AdminHeader = ({ title, subtitle, search, onSearch, onAdd, addLabel = 'Add new' }) => (
  <div className="mb-6 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
    <div>
      <h1 className="text-2xl font-bold">{title}</h1>
      {subtitle && <p className="text-sm text-muted">{subtitle}</p>}
    </div>

    <div className="flex items-center gap-3">
      {onSearch && (
        <div className="relative flex-1 md:w-64">
          <FiSearch className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-subtle" size={15} />
          <input
            value={search}
            onChange={(e) => onSearch(e.target.value)}
            placeholder="Search…"
            aria-label={`Search ${title}`}
            className="input py-2 pl-9 text-sm"
          />
        </div>
      )}
      {onAdd && (
        <Button size="sm" onClick={onAdd} className="shrink-0 gap-1.5">
          <FiPlus size={14} /> {addLabel}
        </Button>
      )}
    </div>
  </div>
);

/**
 * Generic table.
 * `columns`: [{ key, label, render?, className? }]
 * `rowKey`:  field used for React keys (defaults to _id)
 */
export const DataTable = ({ columns, rows, loading, empty = 'Nothing here yet.', rowKey = '_id' }) => {
  if (loading) {
    return (
      <div className="space-y-2 rounded-xl bg-card p-4">
        {Array.from({ length: 6 }).map((_, i) => (
          <Skeleton key={i} className="h-12 w-full rounded-lg" />
        ))}
      </div>
    );
  }

  if (!rows?.length) {
    return (
      <div className="flex flex-col items-center justify-center rounded-xl bg-card py-16 text-center">
        <FiInbox size={28} className="mb-3 text-subtle" />
        <p className="text-sm text-muted">{empty}</p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-xl bg-card">
      <table className="w-full min-w-[640px] text-sm">
        <thead>
          <tr className="border-b border-white/10 text-left text-xs uppercase tracking-wider text-subtle">
            {columns.map((col) => (
              <th key={col.key} className={`p-4 font-semibold ${col.className ?? ''}`}>
                {col.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row[rowKey]} className="border-b border-white/5 transition-colors last:border-0 hover:bg-white/5">
              {columns.map((col) => (
                <td key={col.key} className={`p-4 ${col.className ?? ''}`}>
                  {col.render ? col.render(row) : row[col.key]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

/** Prev/next pager driven by the API's meta block. */
export const Pagination = ({ meta, page, onPage }) => {
  if (!meta || meta.totalPages <= 1) return null;

  return (
    <div className="mt-4 flex items-center justify-between gap-4">
      <p className="text-xs text-muted">
        Page {meta.page} of {meta.totalPages} · {meta.total} total
      </p>

      <div className="flex gap-2">
        <button
          onClick={() => onPage(page - 1)}
          disabled={page <= 1}
          aria-label="Previous page"
          className="grid h-8 w-8 place-items-center rounded-full bg-white/10 disabled:opacity-30 enabled:hover:bg-white/20"
        >
          <FiChevronLeft size={16} />
        </button>
        <button
          onClick={() => onPage(page + 1)}
          disabled={page >= meta.totalPages}
          aria-label="Next page"
          className="grid h-8 w-8 place-items-center rounded-full bg-white/10 disabled:opacity-30 enabled:hover:bg-white/20"
        >
          <FiChevronRight size={16} />
        </button>
      </div>
    </div>
  );
};

/** File input with a live preview, used for covers and artist images. */
export const ImagePicker = ({ label, preview, onChange, hint }) => (
  <div>
    <label className="mb-1.5 block text-sm font-medium">{label}</label>
    <div className="flex items-center gap-4">
      {preview ? (
        <img src={preview} alt="" className="h-16 w-16 rounded-lg object-cover" />
      ) : (
        <div className="grid h-16 w-16 place-items-center rounded-lg bg-white/5 text-xs text-subtle">
          None
        </div>
      )}
      <input
        type="file"
        accept="image/*"
        onChange={(e) => onChange(e.target.files?.[0] ?? null)}
        className="block w-full text-xs text-muted file:mr-3 file:rounded-full file:border-0
                   file:bg-brand file:px-4 file:py-2 file:text-xs file:font-semibold
                   file:text-black hover:file:bg-brand-accent"
      />
    </div>
    {hint && <p className="mt-1 text-xs text-subtle">{hint}</p>}
  </div>
);
