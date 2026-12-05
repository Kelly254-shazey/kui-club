import { useEffect, useState } from 'react';
import { collectionItems, type ApiRecord, type CollectionResponse } from '../api/endpoints';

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
        const items = collectionItems(response).map((item) => ({
          ...item,
          id: String(item.content_id ?? item.id ?? ''),
        }));
        setItems(items);
        if (Array.isArray(response)) {
          setCount(items.length);
          setHasNext(false);
        } else if ('results' in response) {
          setCount(response.count);
          setHasNext(Boolean(response.next));
        } else if (Array.isArray(response.data)) {
          setCount(response.data.length);
          setHasNext(false);
        } else {
          setCount(response.data.total);
          setHasNext(Boolean(response.data.next_page_url));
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
