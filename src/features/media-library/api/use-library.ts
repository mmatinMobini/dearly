import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { getServices } from '@/infrastructure';
import { queryKeys } from '@/shared/constants/query-keys';

export function useLibrary(ownerId: string | undefined) {
  return useQuery({
    queryKey: queryKeys.mediaLibrary.byOwner(ownerId ?? 'anonymous'),
    queryFn: () => getServices().birthdays.listLibrary(ownerId!),
    enabled: Boolean(ownerId),
  });
}

export function useDeleteLibraryMedia(ownerId: string | undefined, onDeletedPageId?: (pageId: string) => void) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (mediaId: string) => {
      const removed = await getServices().media.remove(ownerId!, mediaId);
      return removed;
    },
    onSuccess: async (removed) => {
      if (ownerId) {
        await Promise.all([
          queryClient.invalidateQueries({ queryKey: queryKeys.mediaLibrary.byOwner(ownerId) }),
          queryClient.invalidateQueries({ queryKey: queryKeys.birthdays.list(ownerId) }),
          queryClient.invalidateQueries({ queryKey: queryKeys.birthdays.detail(ownerId, removed.pageId) }),
          queryClient.invalidateQueries({ queryKey: queryKeys.birthdays.activities(ownerId) }),
        ]);
      }
      onDeletedPageId?.(removed.pageId);
    },
  });
}
