import { useCallback, useEffect, useState } from 'react';

export function useSimulatedLoading(delayMs = 600) {
  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState<Date>(() => new Date());

  useEffect(() => {
    const timer = setTimeout(() => {
      setLoading(false);
      setLastUpdated(new Date());
    }, delayMs);
    return () => clearTimeout(timer);
  }, [delayMs]);

  const refresh = useCallback(() => {
    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      setLastUpdated(new Date());
    }, delayMs);
  }, [delayMs]);

  return { loading, lastUpdated, refresh };
}
