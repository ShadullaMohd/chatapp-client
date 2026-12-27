import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import toast, { Toaster } from "react-hot-toast";
import { FiEye, FiEyeOff } from "react-icons/fi";
import api from "../utils/api";
import { isTokenValid } from "../utils/auth";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPass] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);

  const nav = useNavigate();

  useEffect(() => {
    if (isTokenValid(localStorage.getItem("token"))) {
      nav("/chat", { replace: true });
    }
  }, [nav]);

  const handleLogin = async (e) => {
    e.preventDefault();

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      toast.error("Please enter your Gmail and password");
      return;
    }

    setLoading(true);

    try {
      const res = await api.post("/api/auth/login", {
        email: trimmedEmail,
        password,
      });

      localStorage.setItem("token", res.data.token);
      localStorage.setItem("username", res.data.user.username);
      localStorage.setItem("email", res.data.user.email);
      localStorage.setItem("userId", String(res.data.user.id));

      toast.success("✅ Login successful! Redirecting...");
      setTimeout(() => nav("/chat", { replace: true }), 400);
    } catch (err) {
      toast.error(err.response?.data?.message || "Login failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-b from-[#1e1e2f] to-[#2b2b44] px-4 text-white">
      <Toaster position="top-center" />

      <div className="w-full max-w-md bg-[#141826] rounded-2xl shadow-2xl border border-gray-700 p-8">
        <h1 className="text-3xl font-extrabold text-center text-blue-400 mb-6 tracking-wide">
          Welcome Back 👋
        </h1>

        <form onSubmit={handleLogin} className="flex flex-col space-y-4">
          <input
            type="email"
            className="w-full p-3 rounded-lg bg-[#252547] border border-gray-600 text-gray-100 placeholder-gray-400 focus:ring-2 focus:ring-blue-500 outline-none"
            placeholder="Enter your Gmail"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />

          <div className="relative">
            <input
              type={showPass ? "text" : "password"}
              className="w-full p-3 rounded-lg bg-[#252547] border border-gray-600 text-gray-100 placeholder-gray-400 focus:ring-2 focus:ring-blue-500 outline-none"
              placeholder="Password"
              value={password}
              onChange={(e) => setPass(e.target.value)}
            />

            <span
              onClick={() => setShowPass(!showPass)}
              className="absolute right-3 top-3 cursor-pointer text-gray-300 hover:text-white"
            >
              {showPass ? <FiEyeOff size={20} /> : <FiEye size={20} />}
            </span>
          </div>

          <button
            type="submit"
            disabled={loading}
            className={`w-full py-3 rounded-lg font-semibold shadow-md transition-all duration-300 ${
              loading
                ? "bg-blue-400 cursor-not-allowed"
                : "bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700"
            }`}
          >
            {loading ? (
              <div className="w-5 h-5 mx-auto border-2 border-white border-t-transparent rounded-full animate-spin" />
            ) : (
              "Login"
            )}
          </button>
        </form>

        <p className="text-sm text-gray-400 text-center mt-5">
          Don’t have an account?{" "}
          <span
            onClick={() => nav("/register")}
            className="text-blue-400 hover:underline cursor-pointer"
          >
            Create one
          </span>
        </p>
      </div>
    </div>
  );
}
