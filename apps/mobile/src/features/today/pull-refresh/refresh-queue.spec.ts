import { MutationObserver, QueryClient, QueryObserver } from '@tanstack/react-query';
import { queueQueryKey } from '../../../api/query-keys';
import { QUEUE_MUTATION_KEY } from '../queue-data/queue-cache';
import { refreshQueue } from './refresh-queue';

type Row = { id: string; state: 'creating' | 'ready'; heard: boolean };

const key = queueQueryKey('user-1');
const before: Row[] = [{ id: 'a', state: 'creating', heard: false }];
const after: Row[] = [{ id: 'a', state: 'ready', heard: true }];

// The queue as the screen holds it: already read, with an observer that keeps it active.
async function openQueue(queryFn: () => Promise<Row[]>) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  client.setQueryData(key, before);
  const observer = new QueryObserver(client, { queryKey: key, queryFn, staleTime: Infinity });
  const unsubscribe = observer.subscribe(() => undefined);
  return {
    client,
    data: () => client.getQueryData<Row[]>(key),
    close: () => {
      unsubscribe();
      client.clear();
    },
  };
}

// A queue edit that stays in flight, with the optimistic update the real ones make.
function startEdit(client: QueryClient, optimistic: Row[]) {
  let finish: () => void = () => undefined;
  const edit = new MutationObserver(client, {
    mutationKey: QUEUE_MUTATION_KEY,
    mutationFn: () => new Promise<void>((resolve) => (finish = resolve)),
    onMutate: async () => {
      await client.cancelQueries({ queryKey: key });
      client.setQueryData(key, optimistic);
    },
  });
  const done = edit.mutate();
  return {
    settle: async () => {
      finish();
      await done;
    },
  };
}

const tick = () => new Promise((resolve) => setTimeout(resolve, 0));

describe('refreshQueue (pull-to-refresh on «Сегодня»)', () => {
  it('puts the new statuses and heard marks from the server into the cache', async () => {
    const queue = await openQueue(async () => after);

    await refreshQueue(queue.client, key);

    expect(queue.data()).toEqual(after);
    queue.close();
  });

  it('rejects when the read fails and keeps the queue that is on screen', async () => {
    const failure = new Error('offline');
    const queue = await openQueue(() => Promise.reject(failure));

    await expect(refreshQueue(queue.client, key)).rejects.toBe(failure);

    expect(queue.data()).toEqual(before);
    queue.close();
  });

  it('leaves the optimistic state of a queue edit in flight alone', async () => {
    const queue = await openQueue(async () => before);
    const edit = startEdit(queue.client, []);
    await tick();

    await refreshQueue(queue.client, key);

    expect(queue.data()).toEqual([]);
    await edit.settle();
    queue.close();
  });

  it('ends without an error and without undoing an edit that starts during the read', async () => {
    let answer: (rows: Row[]) => void = () => undefined;
    const queue = await openQueue(() => new Promise<Row[]>((resolve) => (answer = resolve)));

    const refreshing = refreshQueue(queue.client, key);
    const edit = startEdit(queue.client, []);
    await tick();
    answer(before);

    await expect(refreshing).resolves.toBeUndefined();
    expect(queue.data()).toEqual([]);
    await edit.settle();
    queue.close();
  });
});
