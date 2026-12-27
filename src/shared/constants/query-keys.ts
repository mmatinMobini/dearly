export const queryKeys = {
  birthdays: {
    all: ['birthdays'] as const,
    list: (ownerId: string) => ['birthdays', ownerId, 'list'] as const,
    detail: (ownerId: string, id: string) => ['birthdays', ownerId, 'detail', id] as const,
    activities: (ownerId: string) => ['birthdays', ownerId, 'activities'] as const,
  },
  publicBirthday: {
    byToken: (token: string) => ['public-birthday', token] as const,
  },
  mediaLibrary: {
    byOwner: (ownerId: string) => ['media-library', ownerId] as const,
  },
} as const;
