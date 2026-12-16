import type { QueryClient, QueryKey } from '@tanstack/react-query';
import { QUEUE_MUTATION_KEY } from '../queue-data/queue-cache';

// The pull-to-refresh of «Сегодня»: one read of the queue (GET /queue), nothing else, so it
// costs nothing (AGENTS.md architecture rule 10). Rejects when the read fails; the data
// already in the cache stays.
export async function refreshQueue(queryClient: QueryClient, key: QueryKey): Promise<void> {
  // An edit in flight has its optimistic state on screen, and the server may not have applied
  // it yet: a read now would undo it. That edit reads the queue again when it settles. An edit
  // that starts during this read cancels it, which resolves here without an error.
  if (queryClient.isMutating({ mutationKey: QUEUE_MUTATION_KEY }) > 0) return;
  await queryClient.refetchQueries({ queryKey: key, exact: true }, { throwOnError: true });
}
