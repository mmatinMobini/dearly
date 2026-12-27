import { useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { useCurrentUser } from '@/features/authentication/api/use-auth';
import type { BirthdayPageView } from '@/features/birthdays/model/types';
import { queryKeys } from '@/shared/constants/query-keys';
import { useDocumentMeta } from '@/shared/hooks/use-document-meta';
import { StepRecipient } from '../components/wizard/step-recipient';
import { WizardShell } from '../components/wizard/wizard-shell';

export default function NewBirthdayPage() {
  useDocumentMeta({ title: 'New birthday — Dearly' });
  const user = useCurrentUser();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const handleCreated = (created: BirthdayPageView) => {
    queryClient.setQueryData(queryKeys.birthdays.detail(user.id, created.id), created);
    void queryClient.invalidateQueries({ queryKey: queryKeys.birthdays.list(user.id) });
    void queryClient.invalidateQueries({ queryKey: queryKeys.birthdays.activities(user.id) });
    navigate(`/dashboard/birthdays/${created.id}/wizard?step=2`);
  };

  return (
    <WizardShell step={1} canNavigate={false} onNavigateStep={() => undefined} label="New birthday">
      <StepRecipient mode="create" ownerId={user.id} onCreate={handleCreated} />
    </WizardShell>
  );
}
