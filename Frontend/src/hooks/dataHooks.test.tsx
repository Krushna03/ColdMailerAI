import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Provider } from "react-redux";
import { configureStore } from "@reduxjs/toolkit";
import authReducer from "../context/authSlice";
import { usePlanUsage } from "./usePlanUsage";
import { useUserCount } from "./useUser";
import { api } from "../utils";

vi.mock("../utils", async (importActual) => {
  const actual: any = await importActual();
  return {
    ...actual,
    api: { get: vi.fn(), post: vi.fn(), patch: vi.fn(), delete: vi.fn() },
  };
});

const createWrapper = (isAuthenticated = false) => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const store = configureStore({
    reducer: { auth: authReducer },
    preloadedState: {
      auth: {
        status: isAuthenticated,
        userData: isAuthenticated ? { _id: "1", username: "Alex", email: "a@b.com" } : null,
      },
    },
  });
  return ({ children }: { children: React.ReactNode }) => (
    <Provider store={store}>
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    </Provider>
  );
};

beforeEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
});

describe("usePlanUsage", () => {
  it("fetches plan usage when authenticated", async () => {
    (api.get as any).mockResolvedValue({ data: { success: true, data: { used: 3, limit: 10 } } });

    const { result } = renderHook(() => usePlanUsage(), { wrapper: createWrapper(true) });

    await waitFor(() => expect(result.current.planUsage).toEqual({ used: 3, limit: 10 }));
    expect(api.get).toHaveBeenCalledWith("/api/v1/email/usage");
  });

  it("does not fetch when unauthenticated", () => {
    const { result } = renderHook(() => usePlanUsage(), { wrapper: createWrapper(false) });
    expect(result.current.planUsage).toBeNull();
    expect(api.get).not.toHaveBeenCalled();
  });
});

describe("useUserCount", () => {
  it("returns the total user count", async () => {
    (api.get as any).mockResolvedValue({ data: { data: { totalUsers: 300 } } });

    const { result } = renderHook(() => useUserCount(), { wrapper: createWrapper() });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(api.get).toHaveBeenCalledWith("/api/v1/user/get-user-count");
    expect(result.current.data).toBe(300);
  });
});
