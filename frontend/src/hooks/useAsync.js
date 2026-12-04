import { useCallback, useEffect, useRef, useState } from 'react';

// Runs an async function on mount / when deps change, ignoring stale responses.
export function useAsync(fn, deps = []) {
  const [state, setState] = useState({ data: null, error: null, loading: true });
  const reqId = useRef(0);
  const fnRef = useRef(fn);
  fnRef.current = fn;

  const run = useCallback(() => {
    const id = ++reqId.current;
    setState((s) => ({ ...s, loading: true, error: null }));
    return fnRef.current().then(
      (data) => {
        if (id === reqId.current) setState({ data, error: null, loading: false });
      },
      (error) => {
        if (id === reqId.current && error?.name !== 'AbortError') setState({ data: null, error, loading: false });
      },
    );
  }, []);

  useEffect(() => {
    run();
    return () => {
      reqId.current += 1;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  return { ...state, reload: run };
}
