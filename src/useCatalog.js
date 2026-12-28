import { useEffect, useState } from "react";
import { catalog } from "./api";

export function useCatalog(operation, params = {}) {
  const key = JSON.stringify(params);
  const [retry, setRetry] = useState(0);
  const [state, setState] = useState({ data: null, loading: Boolean(operation), error: "" });

  useEffect(() => {
    if (!operation) {
      setState({ data: null, loading: false, error: "" });
      return;
    }
    const controller = new AbortController();
    let active = true;
    setState({ data: null, loading: true, error: "" });
    catalog(operation, JSON.parse(key), controller.signal).then(data => {
      if (active) setState({ data, loading: false, error: "" });
    }).catch(error => {
      if (active && error.name !== "AbortError") setState({ data: null, loading: false, error: error.message });
    });
    return () => { active = false; controller.abort(); };
  }, [operation, key, retry]);

  return { ...state, retry: () => setRetry(value => value + 1) };
}
