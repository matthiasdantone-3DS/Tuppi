import { useEffect, useState, type Dispatch, type SetStateAction } from 'react';

export function useStoredState<T>(
  key: string,
  initial: T,
  sanitize: (value: unknown) => T,
): [T, Dispatch<SetStateAction<T>>] {
  const [value, setValue] = useState<T>(() => {
    try {
      const raw = window.localStorage.getItem(key);
      return raw === null ? initial : sanitize(JSON.parse(raw) as unknown);
    } catch {
      return initial;
    }
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Spazio esaurito o storage disabilitato: i dati restano in memoria per questa sessione.
    }
  }, [key, value]);

  return [value, setValue];
}
