import { useEffect, useState } from 'react';
import type { RoomPreview } from '@stellar/shared';
import { fetchRoomPreview } from './api';

const REFRESH_MS = 3000;

export type PreviewState =
  | { kind: 'idle' }
  | { kind: 'loading' }
  | { kind: 'found'; room: RoomPreview }
  | { kind: 'not-found' }
  | { kind: 'error' };

/**
 * Looks a room code up while the player types (debounced) and refreshes it every
 * few seconds, so the menu can say "room is full" before even trying to join.
 * The server re-checks everything on join anyway — this is only UX.
 */
export function useRoomPreview(code: string | null): PreviewState {
  const [result, setResult] = useState<{ code: string; state: PreviewState } | null>(null);

  useEffect(() => {
    if (!code) return;
    const controller = new AbortController();
    const load = () =>
      fetchRoomPreview(code, controller.signal)
        .then((room) =>
          setResult({ code, state: room ? { kind: 'found', room } : { kind: 'not-found' } }),
        )
        .catch(() => {
          if (!controller.signal.aborted) setResult({ code, state: { kind: 'error' } });
        });
    const first = window.setTimeout(load, 300); // debounce typing
    const refresh = window.setInterval(load, REFRESH_MS); // seats change while you look
    return () => {
      window.clearTimeout(first);
      window.clearInterval(refresh);
      controller.abort();
    };
  }, [code]);

  if (!code) return { kind: 'idle' };
  return result?.code === code ? result.state : { kind: 'loading' };
}
