// Get user data from localStorage
export const getUserData = <T = any>(): T | null => {
  try {
    const data = localStorage.getItem("data");
    return data ? JSON.parse(data) : null;
  } catch (error) {
    console.error("Error parsing user data from localStorage:", error);
    return null;
  }
};

// Set user data in localStorage
export const setUserData = (userData: any): void => {
  try {
    localStorage.setItem("data", JSON.stringify(userData));
  } catch (error) {
    console.error("Error setting user data in localStorage:", error);
  }
};

// Remove user data from localStorage
export const removeUserData = (): void => {
  try {
    localStorage.removeItem("data");
  } catch (error) {
    console.error("Error removing user data from localStorage:", error);
  }
};

// Clear all auth-related user data from localStorage
export const clearAuthData = (): void => {
  removeUserData();
};
