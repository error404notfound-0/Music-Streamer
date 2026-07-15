import { useState, useCallback } from 'react';
import { useQuery, useInfiniteQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { genreApi, songApi, artistApi, albumApi } from '../services/endpoints';
import { SongCard, AlbumCard, ArtistCard, CardGrid } from '../components/cards';
import { GridSkeleton, Spinner, EmptyState } from '../components/ui';
import { useInfiniteScroll } from '../hooks';
import { FiMusic } from 'react-icons/fi';

const TABS = ['Genres', 'Songs', 'Artists', 'Albums'];

/** Colourful genre tiles. */
const GenreGrid = ({ onPick }) => {
  const { data, isLoading } = useQuery({ queryKey: ['genres'], queryFn: genreApi.list });

  if (isLoading) return <GridSkeleton count={6} />;

  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
      {data?.map((genre, i) => (
        <motion.button
          key={genre._id}
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: i * 0.05 }}
          whileHover={{ scale: 1.03 }}
          onClick={() => onPick(genre)}
          className="relative aspect-[16/10] overflow-hidden rounded-xl p-4 text-left"
          style={{ background: `linear-gradient(135deg, ${genre.color} 0%, ${genre.color}55 100%)` }}
        >
          <h3 className="text-lg font-bold drop-shadow">{genre.name}</h3>
          <p className="text-xs text-white/80">{genre.songCount} songs</p>
          {/* Tilted art in the corner, Spotify-style */}
          {genre.image && (
            <img
              src={genre.image}
              alt=""
              className="absolute -bottom-2 -right-4 h-20 w-20 rotate-[25deg] rounded-lg object-cover shadow-2xl"
            />
          )}
        </motion.button>
      ))}
    </div>
  );
};

/**
 * Infinite-scrolling list for songs/artists/albums.
 * `fetcher` receives { page } and returns { items, meta }.
 */
const InfiniteGrid = ({ queryKey, fetcher, renderItem, filters }) => {
  const { data, fetchNextPage, hasNextPage, isFetchingNextPage, isLoading } = useInfiniteQuery({
    queryKey: [...queryKey, filters],
    queryFn: ({ pageParam = 1 }) => fetcher({ page: pageParam, limit: 18, ...filters }),
    initialPageParam: 1,
    getNextPageParam: (lastPage) =>
      lastPage.meta?.hasNextPage ? lastPage.meta.page + 1 : undefined,
  });

  const loadMore = useCallback(() => {
    if (hasNextPage && !isFetchingNextPage) fetchNextPage();
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  const sentinel = useInfiniteScroll(loadMore, { enabled: Boolean(hasNextPage) });

  if (isLoading) return <GridSkeleton count={12} />;

  const items = data?.pages.flatMap((p) => p.items) ?? [];
  if (!items.length) {
    return <EmptyState icon={FiMusic} title="Nothing here yet" message="Try a different filter." />;
  }

  return (
    <>
      <CardGrid>{items.map(renderItem)}</CardGrid>

      {/* Sentinel drives the next fetch when it scrolls into view */}
      <div ref={sentinel} className="flex justify-center py-8">
        {isFetchingNextPage && <Spinner size={24} className="text-brand" />}
        {!hasNextPage && items.length > 12 && (
          <p className="text-xs text-subtle">You've reached the end.</p>
        )}
      </div>
    </>
  );
};

const Browse = () => {
  const [tab, setTab] = useState('Genres');
  const [genre, setGenre] = useState(null);

  const pickGenre = (g) => {
    setGenre(g);
    setTab('Songs');
  };

  const filters = genre ? { genre: genre._id } : {};

  return (
    <div className="pt-4">
      <h1 className="mb-6 text-2xl font-bold md:text-3xl">Browse</h1>

      {/* Tabs */}
      <div className="mb-6 flex flex-wrap items-center gap-2">
        {TABS.map((t) => (
          <button
            key={t}
            onClick={() => {
              setTab(t);
              if (t === 'Genres') setGenre(null);
            }}
            className={`rounded-full px-4 py-1.5 text-sm font-semibold transition-colors ${
              tab === t ? 'bg-brand text-black' : 'bg-white/10 text-white hover:bg-white/20'
            }`}
          >
            {t}
          </button>
        ))}

        {genre && (
          <button
            onClick={() => setGenre(null)}
            className="ml-2 rounded-full border border-brand/40 bg-brand/10 px-3 py-1.5 text-xs font-semibold text-brand"
          >
            {genre.name} ✕
          </button>
        )}
      </div>

      {tab === 'Genres' && <GenreGrid onPick={pickGenre} />}

      {tab === 'Songs' && (
        <InfiniteGrid
          queryKey={['browse', 'songs']}
          fetcher={songApi.list}
          filters={filters}
          renderItem={(song) => <SongCard key={song._id} song={song} />}
        />
      )}

      {tab === 'Artists' && (
        <InfiniteGrid
          queryKey={['browse', 'artists']}
          fetcher={artistApi.list}
          filters={filters}
          renderItem={(artist) => <ArtistCard key={artist._id} artist={artist} />}
        />
      )}

      {tab === 'Albums' && (
        <InfiniteGrid
          queryKey={['browse', 'albums']}
          fetcher={albumApi.list}
          filters={filters}
          renderItem={(album) => <AlbumCard key={album._id} album={album} />}
        />
      )}
    </div>
  );
};

export default Browse;
