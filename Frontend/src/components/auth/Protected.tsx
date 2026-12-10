import React, { ReactNode, useEffect, useState } from "react";
import { useLocation, Navigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { login } from "../../context/authSlice";
import { api } from "../../utils/api";
import { clearAuthData } from "../../utils/localStorage";
import PageLoader from "../../loaders/PageLoader";

interface ProtectedProps {
  children: ReactNode;
}

const Protected: React.FC<ProtectedProps> = ({ children }) => {
  const location = useLocation();
  const dispatch = useDispatch();
  const isAuthenticated = useSelector((state: any) => Boolean(state.auth?.status));
  const [status, setStatus] = useState<"checking" | "authed" | "unauthed">(
    isAuthenticated ? "authed" : "checking"
  );

  useEffect(() => {
    if (isAuthenticated) {
      setStatus("authed");
      return;
    }

    let cancelled = false;
    setStatus("checking");

    api
      .get("/api/v1/user/getCurrentUser")
      .then((res) => {
        if (cancelled) return;
        const user = res.data?.data;
        if (user) {
          dispatch(login(user));
          setStatus("authed");
        } else {
          clearAuthData();
          setStatus("unauthed");
        }
      })
      .catch(() => {
        if (cancelled) return;
        clearAuthData();
        setStatus("unauthed");
      });

    return () => {
      cancelled = true;
    };
  }, [isAuthenticated, dispatch]);

  if (status === "checking") {
    return <PageLoader />;
  }

  if (status === "unauthed") {
    return <Navigate to="/sign-in" state={{ from: location }} replace />;
  }

  return <>{children}</>;
};

export default Protected;
