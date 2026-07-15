import { useState, useRef, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useSearchParams, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { FiSearch, FiX, FiClock, FiTrendingUp } from 'react-icons/fi';
import { searchApi, genreApi } from '../services/endpoints';
import { SongRow, ArtistCard, AlbumCard, PlaylistCard, CardGrid, Section } from '../components/cards';
import { Spinner, EmptyState } from '../components/ui';
import { useDebounce, useLocalStorage, useClickOutside } from '../hooks';

const FILTERS = ['all', 'songs', 'artists', 'albums', 'playlists'];

const Search = () => {
  const [params, setParams] = useSearchParams();
  const [query, setQuery] = useState(params.get('q') || '');
  const [filter, setFilter] = useState('all');
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [recent, setRecent] = useLocalStorage('ms-recent-searches', []);
  const inputRef = useRef(null);

  // Debounced so we don't fire a request per keystroke.
  const debounced = useDebounce(query, 350);
  const suggestionsRef = useClickOutside(() => setShowSuggestions(false));

  // Keep ?q= in sync for shareable/back-button-able URLs.
  useEffect(() => {
    if (debounced) setParams({ q: debounced }, { replace: true });
    else setParams({}, { replace: true });
  }, [debounced, setParams]);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const { data, isFetching } = useQuery({
    queryKey: ['search', debounced, filter],
    queryFn: () => searchApi.search(debounced, filter),
    enabled: debounced.trim().length > 0,
  });

  const { data: suggestions } = useQuery({
    queryKey: ['suggestions', query],
    queryFn: () => searchApi.suggestions(query),
    enabled: query.trim().length > 0 && showSuggestions,
  });

  const { data: genres } = useQuery({
    queryKey: ['genres'],
    queryFn: genreApi.list,
    enabled: !debounced,
  });

  /** Remember the term (most-recent first, max 8). */
  const commit = (term) => {
    if (!term.trim()) return;
    setRecent((prev) => [term, ...prev.filter((r) => r !== term)].slice(0, 8));
    setShowSuggestions(false);
  };

  const hasResults = data && data.total > 0;

  return (
    <div className="pt-4">
      {/* ---------- Search field ---------- */}
      <div className="relative mb-6 max-w-2xl" ref={suggestionsRef}>
        <FiSearch className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-black/60" size={20} />
        <input
          ref={inputRef}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setShowSuggestions(true);
          }}
          onKeyDown={(e) => e.key === 'Enter' && commit(query)}
          placeholder="What do you want to listen to?"
          aria-label="Search"
          className="w-full rounded-full bg-white py-3.5 pl-12 pr-12 text-sm font-medium text-black
                     placeholder:text-black/50 focus:outline-none focus:ring-2 focus:ring-brand"
        />
        {query && (
          <button
            onClick={() => {
              setQuery('');
              inputRef.current?.focus();
            }}
            aria-label="Clear search"
            className="absolute right-4 top-1/2 -translate-y-1/2 text-black/60 hover:text-black"
          >
            <FiX size={18} />
          </button>
        )}

        {/* Autocomplete dropdown */}
        <AnimatePresence>
          {showSuggestions && suggestions?.length > 0 && (
            <motion.ul
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="absolute z-20 mt-2 w-full overflow-hidden rounded-xl border border-white/10 bg-elevated shadow-2xl"
            >
              {suggestions.map((s) => (
                <li key={`${s.type}-${s.id}`}>
                  <button
                    onClick={() => {
                      setQuery(s.text);
                      commit(s.text);
                    }}
                    className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm hover:bg-white/10"
                  >
                    <FiSearch size={14} className="text-subtle" />
                    <span className="flex-1 truncate">{s.text}</span>
                    <span className="text-xs capitalize text-subtle">{s.type}</span>
                  </button>
                </li>
              ))}
            </motion.ul>
          )}
        </AnimatePresence>
      </div>

      {/* ---------- Type filters ---------- */}
      {debounced && (
        <div className="mb-6 flex flex-wrap gap-2">
          {FILTERS.map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`rounded-full px-4 py-1.5 text-xs font-semibold capitalize transition-colors ${
                filter === f ? 'bg-brand text-black' : 'bg-white/10 text-white hover:bg-white/20'
              }`}
            >
              {f}
            </button>
          ))}
        </div>
      )}

      {/* ---------- Idle state: recent + genres ---------- */}
      {!debounced && (
        <>
          {recent.length > 0 && (
            <Section
              title="Recent searches"
              action={
                <button onClick={() => setRecent([])} className="text-xs text-muted hover:text-white">
                  Clear
                </button>
              }
            >
              <div className="flex flex-wrap gap-2">
                {recent.map((r) => (
                  <button
                    key={r}
                    onClick={() => setQuery(r)}
                    className="flex items-center gap-2 rounded-full bg-white/10 px-4 py-2 text-sm hover:bg-white/20"
                  >
                    <FiClock size={13} className="text-subtle" />
                    {r}
                  </button>
                ))}
              </div>
            </Section>
          )}

          <Section title="Browse all" subtitle="Jump into a genre">
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
              {genres?.map((g) => (
                <Link
                  key={g._id}
                  to="/browse"
                  className="relative aspect-[16/10] overflow-hidden rounded-xl p-4"
                  style={{ background: `linear-gradient(135deg, ${g.color} 0%, ${g.color}55 100%)` }}
                >
                  <h3 className="font-bold drop-shadow">{g.name}</h3>
                </Link>
              ))}
            </div>
          </Section>
        </>
      )}

      {/* ---------- Loading ---------- */}
      {debounced && isFetching && !data && (
        <div className="flex justify-center py-20">
          <Spinner size={32} className="text-brand" />
        </div>
      )}

      {/* ---------- No results ---------- */}
      {debounced && data && !hasResults && (
        <EmptyState
          icon={FiSearch}
          title={`No results for "${debounced}"`}
          message="Check the spelling, or try a different search term."
        />
      )}

      {/* ---------- Results ---------- */}
      {hasResults && (
        <div className="space-y-10">
          {data.songs?.length > 0 && (
            <Section title="Songs">
              <div className="rounded-xl bg-card/50 p-2">
                {data.songs.map((song, i) => (
                  <SongRow key={song._id} song={song} index={i} queue={data.songs} />
                ))}
              </div>
            </Section>
          )}

          {data.artists?.length > 0 && (
            <Section title="Artists">
              <CardGrid>
                {data.artists.map((a) => <ArtistCard key={a._id} artist={a} />)}
              </CardGrid>
            </Section>
          )}

          {data.albums?.length > 0 && (
            <Section title="Albums">
              <CardGrid>
                {data.albums.map((a) => <AlbumCard key={a._id} album={a} />)}
              </CardGrid>
            </Section>
          )}

          {data.playlists?.length > 0 && (
            <Section title="Playlists">
              <CardGrid>
                {data.playlists.map((p) => <PlaylistCard key={p._id} playlist={p} />)}
              </CardGrid>
            </Section>
          )}
        </div>
      )}
    </div>
  );
};

export default Search;
