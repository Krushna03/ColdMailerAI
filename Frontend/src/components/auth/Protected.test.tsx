import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import { Provider } from "react-redux";
import { configureStore } from "@reduxjs/toolkit";
import authReducer from "../../context/authSlice";
import Protected from "./Protected";
import { api } from "../../utils/api";

const renderGuarded = (preloadedStatus = false) => {
  const store = configureStore({
    reducer: { auth: authReducer },
    preloadedState: {
      auth: {
        status: preloadedStatus,
        userData: preloadedStatus ? { _id: "1", username: "Alex", email: "a@b.com" } : null,
      },
    },
  });

  return render(
    <Provider store={store}>
      <MemoryRouter initialEntries={["/secret"]}>
        <Routes>
          <Route
            path="/secret"
            element={
              <Protected>
                <div>Secret content</div>
              </Protected>
            }
          />
          <Route path="/sign-in" element={<div>Sign in page</div>} />
        </Routes>
      </MemoryRouter>
    </Provider>
  );
};

describe("Protected", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it("renders children when Redux auth status is true", () => {
    renderGuarded(true);
    expect(screen.getByText("Secret content")).toBeInTheDocument();
  });

  it("verifies httpOnly cookie session via /getCurrentUser when Redux state is empty", async () => {
    const getSpy = vi.spyOn(api, "get").mockResolvedValue({
      data: { data: { _id: "1", username: "Alex", email: "a@b.com" } },
    });

    renderGuarded(false);

    await waitFor(() => {
      expect(screen.getByText("Secret content")).toBeInTheDocument();
    });
    expect(getSpy).toHaveBeenCalledWith("/api/v1/user/getCurrentUser");
  });

  it("redirects to sign-in when cookie session check fails", async () => {
    vi.spyOn(api, "get").mockRejectedValue(new Error("Unauthorized"));

    renderGuarded(false);

    await waitFor(() => {
      expect(screen.getByText("Sign in page")).toBeInTheDocument();
    });
    expect(screen.queryByText("Secret content")).not.toBeInTheDocument();
  });
});
