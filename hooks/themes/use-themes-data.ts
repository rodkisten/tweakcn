import { themeKeys } from "./theme-cache-keys";
import { authClient } from "@/lib/auth-client";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { getThemes, getTheme } from "@/actions/themes";
import { Theme } from "@/types/theme";

export type ThemeWithPublished = Awaited<ReturnType<typeof getThemes>>[number];

export { themeKeys } from "./theme-cache-keys";

export function useThemesData(initialData?: ThemeWithPublished[]) {
  // UAI_AUTH_SCOPED_QUERY
  const { data: session, isPending } = authClient.useSession();
  const userId = isPending ? undefined : session?.user?.id;

  return useQuery({
    queryKey: themeKeys.accountList(userId ?? null),
    enabled: Boolean(userId),
    queryFn: getThemes,
    initialData: userId ? initialData?.filter((theme) => theme.userId === userId) : undefined,
    staleTime: 1000 * 60 * 5, // 5 minutes
  });
}

export function useThemeData(themeId: string | null, initialData?: Theme) {
  return useQuery({
    queryKey: themeKeys.detail(themeId!),
    queryFn: () => getTheme(themeId!),
    enabled: !!themeId,
    initialData,
    staleTime: 1000 * 60 * 10, // 10 minutes for individual themes
  });
}

export function usePrefetchThemes() {
  const queryClient = useQueryClient();

  return (themeIds: string[]) => {
    themeIds.forEach((id) => {
      queryClient.prefetchQuery({
        queryKey: themeKeys.detail(id),
        queryFn: () => getTheme(id),
        staleTime: 1000 * 60 * 10,
      });
    });
  };
}
