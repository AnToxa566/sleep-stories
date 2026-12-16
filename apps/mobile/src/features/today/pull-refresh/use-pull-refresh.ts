import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useState } from 'react';
import { toastForError } from '../../../api/error-toast';
import { queueQueryKey } from '../../../api/query-keys';
import { showToast } from '../../../ui/toast/toast-store';
import { useSessionStore } from '../../auth/session/session-store';
import { refreshQueue } from './refresh-queue';

// The spinner of «Сегодня». `refreshing` is set by a pull only: the query's own `isFetching`
// is also true during the 5 s poll and on the return to the screen.
export function usePullRefresh() {
  const queryClient = useQueryClient();
  const userId = useSessionStore((state) => state.userId);
  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    void refreshQueue(queryClient, queueQueryKey(userId))
      .catch((error: unknown) => showToast({ label: toastForError(error) }))
      .finally(() => setRefreshing(false));
  }, [queryClient, userId]);

  return { refreshing, onRefresh };
}
