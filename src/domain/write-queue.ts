import { SaveStatus, TournamentPatch } from 'types/tournament';

export interface WriteQueueState {
  pending: TournamentPatch;
  status: SaveStatus;
}

interface WriteQueueOptions {
  send: (patch: TournamentPatch) => Promise<void>;
  onChange: (state: WriteQueueState) => void;
  /** A fatal error (e.g. permission denied) drops the pending edits instead of retrying. */
  isFatal: (error: unknown) => boolean;
  onFatal: (error: unknown) => void;
  debounceMs?: number;
  retryMs?: number;
}

/**
 * Coalesces keystrokes into one write at a time (only the fields that changed),
 * keeping them visible until the server confirms and retrying when offline.
 */
export function createWriteQueue({ send, onChange, isFatal, onFatal, debounceMs = 400, retryMs = 3000 }: WriteQueueOptions) {
  let pending: TournamentPatch = {};
  let timer: ReturnType<typeof setTimeout> | undefined;
  let inFlight: Promise<void> | null = null;

  const emit = (status: SaveStatus) => onChange({ pending, status });

  const schedule = (ms: number) => {
    clearTimeout(timer);
    timer = setTimeout(() => void flush(), ms);
  };

  async function write() {
    const batch = { ...pending };
    try {
      await send(batch);
    } catch (error) {
      if (isFatal(error)) {
        pending = {};
        emit('saved');
        onFatal(error);
      } else {
        emit('error');
        schedule(retryMs);
      }
      return;
    }
    // Keep fields edited again while the request was in flight.
    pending = Object.fromEntries(Object.entries(pending).filter(([path, value]) => batch[path] !== value));
    const remaining = Object.keys(pending).length > 0;
    emit(remaining ? 'saving' : 'saved');
    if (remaining) schedule(debounceMs);
  }

  function flush(): Promise<void> {
    clearTimeout(timer);
    if (inFlight) return inFlight;
    if (!Object.keys(pending).length) return Promise.resolve();
    inFlight = write().finally(() => (inFlight = null));
    return inFlight;
  }

  return {
    enqueue(path: string, value: unknown) {
      pending = { ...pending, [path]: value };
      emit('saving');
      schedule(debounceMs);
    },
    flush,
    /** Drops unsent edits and waits for the request in flight, before a draw or reset replaces the data. */
    async discard() {
      clearTimeout(timer);
      pending = {};
      await inFlight;
      clearTimeout(timer);
      pending = {};
      emit('saved');
    }
  };
}

export type WriteQueue = ReturnType<typeof createWriteQueue>;
