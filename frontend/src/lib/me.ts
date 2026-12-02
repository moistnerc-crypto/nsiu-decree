import { useAuth } from "@clerk/react";
import { useQuery } from "@tanstack/react-query";
import { apiGet } from "@/lib/api";
import type { MeOut } from "@/lib/court";

/** Who the signed-in visitor is in the Court (member is null until they swear in or claim a profile). */
export function useMe() {
  const { isSignedIn, userId } = useAuth();
  const q = useQuery({
    queryKey: ["me", userId],
    queryFn: () => apiGet<MeOut>("/me"),
    enabled: !!isSignedIn,
    retry: 1,
  });
  return { ...q, isSignedIn: !!isSignedIn, me: isSignedIn && !q.isError ? q.data : undefined };
}
