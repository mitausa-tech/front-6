import { useEffect, useState } from 'react';

/** Učitava podatke jednom; vraća { data, error, loading }. Greška je već običan tekst (ApiError). */
export function useAsync(load, deps = []) {
  const [state, setState] = useState({ data: null, error: '', loading: true });
  useEffect(() => {
    let alive = true;
    // Namjerno: pri promjeni `deps` treba ponovno prikazati učitavanje prije novog zahtjeva.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setState({ data: null, error: '', loading: true });
    load().then(
      (data) => alive && setState({ data, error: '', loading: false }),
      (err) => alive && setState({ data: null, error: err.message, loading: false }),
    );
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return state;
}
