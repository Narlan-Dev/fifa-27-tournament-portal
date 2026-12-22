import { HttpClient } from './http-client';
import { applyStreamEvent } from './stream-state';

export type StreamStatus = 'connecting' | 'open' | 'error';

interface StreamOptions {
  onData: (data: unknown) => void;
  onStatus?: (status: StreamStatus) => void;
}

const RETRY_MS = 5000;

const parse = (event: Event): { path: string; data: unknown } | null => {
  try {
    const parsed = JSON.parse((event as MessageEvent<string>).data);
    return typeof parsed?.path === 'string' ? parsed : null;
  } catch {
    return null;
  }
};

/** Realtime Database REST streaming (Server-Sent Events), without downloading the database SDK. */
export function subscribe(path: string, { onData, onStatus }: StreamOptions): () => void {
  let closed = false;
  let source: EventSource | null = null;
  let retryTimer: ReturnType<typeof setTimeout> | undefined;
  let state: unknown = null;

  const scheduleRetry = () => {
    onStatus?.('error');
    if (!closed) retryTimer = setTimeout(connect, RETRY_MS);
  };

  async function connect() {
    onStatus?.('connecting');
    state = null;

    let url: string;
    try {
      url = await HttpClient.streamUrl(path);
    } catch {
      scheduleRetry();
      return;
    }
    if (closed) return;

    const current = new EventSource(url);
    source = current;

    current.addEventListener('open', () => onStatus?.('open'));

    (['put', 'patch'] as const).forEach((type) =>
      current.addEventListener(type, (event) => {
        const message = parse(event);
        if (!message) return;
        state = applyStreamEvent(state, type, message.path, message.data);
        onData(state);
      })
    );

    const reconnect = () => {
      current.close();
      scheduleRetry();
    };
    current.addEventListener('auth_revoked', reconnect);
    current.addEventListener('cancel', reconnect);

    current.addEventListener('error', () => {
      onStatus?.('error');
      if (current.readyState === EventSource.CLOSED) reconnect();
    });
  }

  void connect();

  return () => {
    closed = true;
    clearTimeout(retryTimer);
    source?.close();
  };
}
