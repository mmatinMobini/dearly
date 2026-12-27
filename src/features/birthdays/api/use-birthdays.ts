import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type {
  BirthdayPageSummary,
  BirthdayPageView,
} from '@/features/birthdays/model/types';
import { queryKeys } from '@/shared/constants/query-keys';
import { getServices } from '@/infrastructure';
import type { CreateDraftInput } from '@/infrastructure/services/birthday-service';

export function useBirthdayList(ownerId: string | undefined) {
  return useQuery({
    queryKey: queryKeys.birthdays.list(ownerId ?? 'anonymous'),
    queryFn: () => getServices().birthdays.list(ownerId!),
    enabled: Boolean(ownerId),
    select: (pages) => pages,
  });
}

export function useBirthdayDetail(ownerId: string | undefined, id: string | undefined) {
  return useQuery({
    queryKey: queryKeys.birthdays.detail(ownerId ?? 'anonymous', id ?? 'missing'),
    queryFn: () => getServices().birthdays.getForEditing(ownerId!, id!),
    enabled: Boolean(ownerId && id),
  });
}

export function useActivities(ownerId: string | undefined) {
  return useQuery({
    queryKey: queryKeys.birthdays.activities(ownerId ?? 'anonymous'),
    queryFn: () => getServices().birthdays.listActivities(ownerId!),
    enabled: Boolean(ownerId),
  });
}

/** Patch a single summary in the list cache when a page transitions status. */
function patchSummary(
  summaries: BirthdayPageSummary[] | undefined,
  page: BirthdayPageView,
): BirthdayPageSummary[] | undefined {
  if (!summaries) return summaries;
  return summaries.map((summary) =>
    summary.id === page.id
      ? {
          ...summary,
          title: page.title,
          recipientName: page.recipientName,
          relationship: page.relationship,
          birthdayDate: page.birthdayDate,
          status: page.status,
          theme: page.theme,
          shareToken: page.shareToken,
          publishedAt: page.publishedAt,
          updatedAt: page.updatedAt,
        }
      : summary,
  );
}

function useInvalidateBirthdays(ownerId: string | undefined) {
  const queryClient = useQueryClient();
  return async (pageId?: string) => {
    if (!ownerId) return;
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: queryKeys.birthdays.list(ownerId) }),
      queryClient.invalidateQueries({ queryKey: queryKeys.birthdays.activities(ownerId) }),
      queryClient.invalidateQueries({ queryKey: queryKeys.mediaLibrary.byOwner(ownerId) }),
      pageId
        ? queryClient.invalidateQueries({ queryKey: queryKeys.birthdays.detail(ownerId, pageId) })
        : Promise.resolve(),
    ]);
  };
}

export function useCreateDraft(ownerId: string | undefined) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateDraftInput) => getServices().birthdays.createDraft(ownerId!, input),
    onSuccess: async (page) => {
      if (ownerId) {
        queryClient.setQueryData(queryKeys.birthdays.detail(ownerId, page.id), page);
      }
      await invalidateListAndActivity(queryClient, ownerId);
    },
  });
}

async function invalidateListAndActivity(
  queryClient: ReturnType<typeof useQueryClient>,
  ownerId: string | undefined,
): Promise<void> {
  if (!ownerId) return;
  await Promise.all([
    queryClient.invalidateQueries({ queryKey: queryKeys.birthdays.list(ownerId) }),
    queryClient.invalidateQueries({ queryKey: queryKeys.birthdays.activities(ownerId) }),
  ]);
}

type StatusAction = 'publish' | 'unpublish' | 'archive' | 'restore';

export function useStatusAction(ownerId: string | undefined) {
  const queryClient = useQueryClient();
  const invalidate = useInvalidateBirthdays(ownerId);
  return useMutation({
    mutationFn: ({ id, action }: { id: string; action: StatusAction }): Promise<BirthdayPageView> => {
      const service = getServices().birthdays;
      switch (action) {
        case 'publish':
          return service.publish(ownerId!, id);
        case 'unpublish':
          return service.unpublish(ownerId!, id);
        case 'archive':
          return service.archive(ownerId!, id);
        case 'restore':
          return service.restore(ownerId!, id);
      }
    },
    onSuccess: async (page) => {
      if (ownerId) {
        queryClient.setQueryData(queryKeys.birthdays.detail(ownerId, page.id), page);
        queryClient.setQueryData<BirthdayPageSummary[]>(
          queryKeys.birthdays.list(ownerId),
          (current) => patchSummary(current, page),
        );
      }
      await invalidate(page.id);
    },
  });
}

export function useDuplicateBirthday(ownerId: string | undefined) {
  const queryClient = useQueryClient();
  const invalidate = useInvalidateBirthdays(ownerId);
  return useMutation({
    mutationFn: (id: string) => getServices().birthdays.duplicate(ownerId!, id),
    onSuccess: async (page) => {
      if (ownerId) {
        queryClient.setQueryData(queryKeys.birthdays.detail(ownerId, page.id), page);
      }
      await invalidate();
    },
  });
}

export function useDeleteBirthday(ownerId: string | undefined) {
  const queryClient = useQueryClient();
  const invalidate = useInvalidateBirthdays(ownerId);
  return useMutation({
    mutationFn: (id: string) => getServices().birthdays.remove(ownerId!, id),
    onSuccess: async (_data, id) => {
      if (ownerId) {
        queryClient.removeQueries({ queryKey: queryKeys.birthdays.detail(ownerId, id) });
      }
      await invalidate();
    },
  });
}

/** Reset cached detail when the editor saves so lists reflect new titles. */
export function useSyncPageCaches(ownerId: string | undefined) {
  const queryClient = useQueryClient();
  return (page: BirthdayPageView) => {
    if (!ownerId) return;
    queryClient.setQueryData(queryKeys.birthdays.detail(ownerId, page.id), page);
  };
}
