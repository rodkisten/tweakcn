export const themeKeys = {
  all: ["themes"] as const,
  accountList: (userId: string | null) =>
    [...themeKeys.lists(), userId] as const,
  lists: () => [...themeKeys.all, "list"] as const,
  list: (filters: Record<string, unknown>) =>
    [...themeKeys.lists(), { filters }] as const,
  details: () => [...themeKeys.all, "detail"] as const,
  detail: (id: string) => [...themeKeys.details(), { id }] as const,
};
