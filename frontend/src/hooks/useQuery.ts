import { useState, useEffect, useCallback, useRef } from "react";

interface QueryResult<T> {
  data: T | undefined;
  isLoading: boolean;
  error: Error | null;
  refetch: () => void;
}

export function useQuery<T>(
  key: (string | undefined)[],
  fetcher: () => Promise<T>
): QueryResult<T> {
  const [data, setData] = useState<T>();
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const keyRef = useRef(JSON.stringify(key));

  const execute = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const result = await fetcher();
      setData(result);
    } catch (e) {
      setError(e instanceof Error ? e : new Error(String(e)));
    } finally {
      setIsLoading(false);
    }
  }, [fetcher]);

  useEffect(() => {
    const newKey = JSON.stringify(key);
    if (newKey !== keyRef.current) {
      keyRef.current = newKey;
    }
    execute();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [JSON.stringify(key)]);

  return { data, isLoading, error, refetch: execute };
}
