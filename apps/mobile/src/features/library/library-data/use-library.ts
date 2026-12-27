import { HeardListResponseSchema } from '@sleep-stories/contracts';
import { useQuery } from '@tanstack/react-query';
import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef } from 'react';
import { apiFetch } from '../../../api/http/api-fetch';
import { topicsUserKey } from '../../../api/query-keys';
import { useSessionStore } from '../../auth/session/session-store';

// The library lives under the topics prefix on purpose: every hook that adds, removes or
// unmarks a topic, or changes the voice, the styles or the interests, already patches or
// invalidates that prefix, so the library follows them with no change to those hooks.
export const libraryQueryKey = (userId: string | null) =>
  [...topicsUserKey(userId), 'library'] as const;

// GET /topics/heard: the stories the person has heard, each once, newest first. It creates no
// job. «Библиотека» is a tab that stays mounted, so the list is read again each time the tab
// gains focus (the first focus is the mount's own fetch) and when the app returns to the
// foreground; it is NOT polled.
export function useLibrary() {
  const status = useSessionStore((state) => state.status);
  const userId = useSessionStore((state) => state.userId);
  const query = useQuery({
    queryKey: libraryQueryKey(userId),
    queryFn: () =>
      apiFetch({
        method: 'GET',
        path: '/topics/heard',
        responseSchema: HeardListResponseSchema,
      }),
    enabled: status === 'signedIn' && userId !== null,
    refetchOnMount: true,
  });
  const { refetch, isFetched } = query;
  const fetchedRef = useRef(isFetched);
  useEffect(() => {
    fetchedRef.current = isFetched;
  }, [isFetched]);
  useFocusEffect(
    useCallback(() => {
      if (!fetchedRef.current) return;
      void refetch();
    }, [refetch]),
  );
  return query;
}
