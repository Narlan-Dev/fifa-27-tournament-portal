import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { createWriteQueue, WriteQueueState } from 'domain/write-queue';

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

const setup = (send = vi.fn().mockResolvedValue(undefined)) => {
  let state: WriteQueueState = { pending: {}, status: 'saved' };
  const onFatal = vi.fn();
  const queue = createWriteQueue({
    send,
    onChange: (next) => (state = next),
    isFatal: (error) => (error as Error).message === 'denied',
    onFatal
  });
  return { queue, send, onFatal, state: () => state };
};

describe('write queue', () => {
  it('coalesces keystrokes into one write of the changed fields', async () => {
    const { queue, send, state } = setup();
    queue.enqueue('knockoutScores/q1', '2');
    queue.enqueue('knockoutScores/q1', '2-1');
    expect(state().status).toBe('saving');
    await vi.advanceTimersByTimeAsync(400);
    expect(send).toHaveBeenCalledExactlyOnceWith({ 'knockoutScores/q1': '2-1' });
    expect(state()).toEqual({ pending: {}, status: 'saved' });
  });

  it('keeps the edit and retries after a network failure', async () => {
    const { queue, send, state } = setup(vi.fn().mockRejectedValueOnce(new Error('offline')).mockResolvedValue(undefined));
    queue.enqueue('a', '1');
    await vi.advanceTimersByTimeAsync(400);
    expect(state()).toEqual({ pending: { a: '1' }, status: 'error' });
    await vi.advanceTimersByTimeAsync(3000);
    expect(send).toHaveBeenCalledTimes(2);
    expect(state().status).toBe('saved');
  });

  it('drops edits when permission is denied', async () => {
    const { queue, onFatal, state } = setup(vi.fn().mockRejectedValue(new Error('denied')));
    queue.enqueue('a', '1');
    await vi.advanceTimersByTimeAsync(400);
    expect(onFatal).toHaveBeenCalledOnce();
    expect(state().pending).toEqual({});
  });

  it('does not lose an edit made while a write is in flight', async () => {
    let release = () => {};
    const slow = () => new Promise<void>((resolve) => (release = resolve));
    const { queue, send } = setup(vi.fn().mockImplementationOnce(slow).mockResolvedValue(undefined));
    queue.enqueue('a', '1');
    await vi.advanceTimersByTimeAsync(400);
    queue.enqueue('a', '12');
    release();
    await vi.advanceTimersByTimeAsync(400);
    expect(send).toHaveBeenLastCalledWith({ a: '12' });
  });

  it('discards unsent edits before a draw', async () => {
    const { queue, send } = setup();
    queue.enqueue('a', '1');
    await queue.discard();
    await vi.advanceTimersByTimeAsync(5000);
    expect(send).not.toHaveBeenCalled();
  });
});
