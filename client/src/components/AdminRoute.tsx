import { Navigate, Outlet } from "react-router";

import { useAuth } from "../context/AuthContext";

function AdminRoute() {
  const { user } = useAuth();

  // Only administrators can access nested admin routes.
  if (user?.role !== "ADMIN") {
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
}

export default AdminRoute;