import { useEffect, useState } from 'react';
import type { ApiRecord, CollectionResponse } from '../api/endpoints';

type Loader<T> = (search: string, page: number) => Promise<CollectionResponse<T>>;

export function useDomainPage<T extends ApiRecord>(loader: Loader<T>, search: string, page: number) {
  const [items, setItems] = useState<T[]>([]);
  const [count, setCount] = useState<number>();
  const [hasNext, setHasNext] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [refreshVersion, setRefreshVersion] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    loader(search, page)
      .then((response) => {
        if (!active) return;
        if (Array.isArray(response)) {
          setItems(response);
          setCount(response.length);
          setHasNext(false);
        } else {
          setItems(response.results);
          setCount(response.count);
          setHasNext(Boolean(response.next));
        }
      })
      .catch((caught: unknown) => {
        if (active) setError(caught instanceof Error ? caught.message : 'Unable to load records from the KUI API.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [loader, page, refreshVersion, search]);

  return {
    items,
    count,
    hasNext,
    loading,
    error,
    reload: () => setRefreshVersion((version) => version + 1),
  };
}
