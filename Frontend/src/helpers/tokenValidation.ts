import { useCallback } from "react";
import { useDispatch } from "react-redux";
import { logout } from "../context/authSlice";
import { useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "../hooks/use-toast";
import { api, clearAuthData } from "../utils";

interface EnsureAuthenticatedOptions {
  missingMessage?: string;
}

export const ensureAuthenticated = (
  isAuthenticated: boolean,
  logoutUser: (message: string) => void,
  {
    missingMessage = "Authentication required. Please log in.",
  }: EnsureAuthenticatedOptions = {}
): boolean => {
  if (!isAuthenticated) {
    logoutUser(missingMessage);
    return false;
  }
  return true;
};

export interface LogoutOptions {
  message?: string;
  title?: string;
  variant?: "default" | "destructive";
  redirectTo?: string;
  showToast?: boolean;
}

export const useLogout = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  return useCallback(async (options: string | LogoutOptions = {}) => {
    const {
      message = "Session expired. Please log in again.",
      title = "Authentication Required",
      variant = "destructive",
      redirectTo = "/sign-in",
      showToast = true,
    }: LogoutOptions = typeof options === "string" ? { message: options } : options;

    try {
      await api.post(`/api/v1/user/logout`, {});
    } catch (error) {
      console.error("Error invalidating session on logout:", error);
    }

    clearAuthData();
    dispatch(logout());
    navigate(redirectTo);
    queryClient.clear();

    if (showToast) {
      toast({ title, description: message, variant });
    }
  }, [dispatch, navigate, toast, queryClient]);
};
