import { Navigate } from "react-router-dom";
import { clearSession, isTokenValid } from "./utils/auth";

export default function ProtectedRoute({ children }) {
  const token = localStorage.getItem("token");
  if (!isTokenValid(token)) {
    clearSession();
    return <Navigate to="/" replace />;
  }
  return children;
}
