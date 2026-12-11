import { useEffect, useState } from 'react';

export function navigate(to: string): void {
  window.history.pushState({}, '', to);
  window.dispatchEvent(new PopStateEvent('popstate'));
}

export function replaceQuery(name: string, value: string): void {
  const url = new URL(window.location.href);
  url.searchParams.set(name, value);
  window.history.replaceState({}, '', url.toString());
}

export function readQuery(name: string): string | null {
  return new URLSearchParams(window.location.search).get(name);
}

export function usePath(): string {
  const [path, setPath] = useState(window.location.pathname);
  useEffect(() => {
    const onPop = () => setPath(window.location.pathname);
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);
  return path;
}

export function matchBatchId(path: string): string | null {
  const match = /^\/data\/imports\/([^/]+)$/.exec(path);
  if (!match) return null;
  if (match[1] === 'new') return null;
  return decodeURIComponent(match[1]);
}
