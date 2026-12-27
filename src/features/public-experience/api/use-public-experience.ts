import { useQuery } from '@tanstack/react-query';
import { getServices } from '@/infrastructure';
import { queryKeys } from '@/shared/constants/query-keys';

export function usePublicExperience(token: string | undefined) {
  return useQuery({
    queryKey: queryKeys.publicBirthday.byToken(token ?? 'missing'),
    queryFn: () => getServices().birthdays.getPublicExperience(token!),
    enabled: Boolean(token),
    staleTime: 60_000,
    retry: (failureCount, error) => {
      if (error instanceof Error && 'code' in error && (error as { code?: string }).code === 'NOT_FOUND') {
        return false;
      }
      return failureCount < 2;
    },
  });
}
