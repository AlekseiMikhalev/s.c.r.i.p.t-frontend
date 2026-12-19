import { queryOptions, useMutation, useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';
import { apiRequest } from '@/shared/api/http';
import { activitySchema, notificationsSchema } from './schemas';

const notificationSummarySchema = z.object({ unreadCount: z.number().int().nonnegative() });

export const activityKeys = {
  all: ['activity'] as const,
  summary: () => [...activityKeys.all, 'summary'] as const,
  notifications: () => [...activityKeys.all, 'notifications'] as const,
  recent: () => [...activityKeys.all, 'recent'] as const,
};

/** Unread count for the bell in the app header; refreshed every minute while visible. */
export const notificationSummaryQueryOptions = () =>
  queryOptions({
    queryKey: activityKeys.summary(),
    queryFn: ({ signal }) =>
      apiRequest('/notifications/summary', notificationSummarySchema, { signal }),
    refetchInterval: 60_000,
  });

export const notificationsQueryOptions = () =>
  queryOptions({
    queryKey: activityKeys.notifications(),
    queryFn: ({ signal }) => apiRequest('/notifications', notificationsSchema, { signal }),
  });

export const activityQueryOptions = () =>
  queryOptions({
    queryKey: activityKeys.recent(),
    queryFn: ({ signal }) => apiRequest('/me/activity', activitySchema, { signal }),
  });

/**
 * Marks one notification (`id`) or all of them (`null`) as read, optimistically, in the list and
 * in the header's unread count.
 */
export function useMarkRead() {
  const queryClient = useQueryClient();
  const list = notificationsQueryOptions().queryKey;
  const summary = notificationSummaryQueryOptions().queryKey;
  return useMutation({
    mutationFn: (id: string | null) =>
      apiRequest(
        id === null ? '/notifications/read-all' : `/notifications/${encodeURIComponent(id)}/read`,
        z.undefined(),
        { method: 'POST' },
      ),
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey: list });
      const previous = queryClient.getQueryData(list);
      if (previous) {
        const items = previous.items.map((item) =>
          id === null || item.id === id ? { ...item, read: true } : item,
        );
        const unreadCount = items.filter((item) => !item.read).length;
        queryClient.setQueryData(list, { items, unreadCount });
        queryClient.setQueryData(summary, { unreadCount });
      }
      return { previous };
    },
    onError: (_error, _id, context) => {
      if (context?.previous) queryClient.setQueryData(list, context.previous);
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: activityKeys.all }),
  });
}
