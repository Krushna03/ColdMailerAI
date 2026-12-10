import { useQuery } from "@tanstack/react-query";
import { useSelector } from "react-redux";
import { api } from "../utils";
import { queryKeys } from "./queryKeys";

export function usePlanUsage() {
  const isAuthenticated = useSelector((state: any) => Boolean(state.auth?.status));

  const { data, isLoading } = useQuery({
    queryKey: queryKeys.planUsage,
    queryFn: async () => {
      const response = await api.get(`/api/v1/email/usage`);
      return response.data.success ? response.data.data : null;
    },
    enabled: isAuthenticated,
  });

  return { planUsage: data ?? null, usageLoading: isAuthenticated && isLoading };
}
