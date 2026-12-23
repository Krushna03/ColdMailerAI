import { useEffect } from "react";
import { useMutation, useQuery, useQueryClient, UseQueryResult } from "@tanstack/react-query";
import { useDispatch, useSelector } from "react-redux";
import { login } from "../context/authSlice";
import { useLogout } from "../helpers/tokenValidation";
import { api, getErrorMessage } from "../utils";
import { queryKeys } from "./queryKeys";
import { SenderProfile, User } from "../types/user";

// GET /api/v1/user/get-user-count — public landing-page counter.
export function useUserCount(): UseQueryResult<number, Error> {
  return useQuery({
    queryKey: queryKeys.userCount,
    queryFn: async () => {
      const response = await api.get(`/api/v1/user/get-user-count`);
      return response.data?.data?.totalUsers;
    },
  });
}

// GET /api/v1/user/getCurrentUser
export function useCurrentUser(): UseQueryResult<User, Error> {
  const dispatch = useDispatch();
  const logoutUser = useLogout();
  const isAuthenticated = useSelector((state: any) => Boolean(state.auth?.status));
  const reduxUser = useSelector((state: any) => state.auth.userData as User | null);

  const query = useQuery<User, Error>({
    queryKey: queryKeys.currentUser,
    queryFn: async () => {
      const response = await api.get(`/api/v1/user/getCurrentUser`);
      return response.data?.data;
    },
    enabled: isAuthenticated || Boolean(reduxUser),
    placeholderData: reduxUser ?? undefined,
  });

  const { data, isSuccess, isError, error, isPlaceholderData } = query;

  useEffect(() => {
    if (isSuccess && data && !isPlaceholderData) {
      dispatch(login(data));
    }
  }, [isSuccess, data, isPlaceholderData, dispatch]);

  useEffect(() => {
    if (isError) {
      console.error("Error while validating token:", error);
      logoutUser({
        title: "Authentication Error",
        message: getErrorMessage(error, "Please log in again"),
      });
    }
  }, [isError, error, logoutUser]);

  return query;
}

export interface UpdateSenderProfilePayload {
  senderProfile?: SenderProfile;
  onboardingCompleted?: boolean;
  onboardingSkipped?: boolean;
}

// PATCH /api/v1/user/sender-profile
export function useUpdateSenderProfile() {
  const dispatch = useDispatch();
  const queryClient = useQueryClient();

  return useMutation<User, Error, UpdateSenderProfilePayload>({
    mutationFn: async (payload) => {
      const response = await api.patch("/api/v1/user/sender-profile", payload);
      if (!response.data?.success) {
        throw new Error(response.data?.message || "Failed to update sender profile");
      }
      return response.data.data;
    },
    onSuccess: (updatedUser) => {
      dispatch(login(updatedUser));
      localStorage.setItem("user", JSON.stringify(updatedUser));
      queryClient.setQueryData(queryKeys.currentUser, updatedUser);
      queryClient.invalidateQueries({ queryKey: queryKeys.currentUser });
    },
  });
}

// POST /api/v1/user/sender-profile/extract-url
export function useExtractSenderProfileUrl() {
  return useMutation<
    { company: string; valueProposition: string; targetAudience: string; proofPoint: string },
    Error,
    string
  >({
    mutationFn: async (url: string) => {
      const response = await api.post("/api/v1/user/sender-profile/extract-url", { url });
      if (!response.data?.success) {
        throw new Error(response.data?.message || "Could not extract profile from URL");
      }
      return response.data.data;
    },
  });
}
