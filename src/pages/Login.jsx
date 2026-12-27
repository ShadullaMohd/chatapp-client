import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import toast, { Toaster } from "react-hot-toast";
import {
  FiArrowRight,
  FiEye,
  FiEyeOff,
  FiLock,
  FiMail,
  FiMessageCircle,
  FiShield,
} from "react-icons/fi";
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

      toast.success("Welcome back! Redirecting...");
      setTimeout(() => nav("/chat", { replace: true }), 400);
    } catch (err) {
      toast.error(err.response?.data?.message || "Login failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen flex items-center justify-center bg-[#090d16] px-4 py-10 text-slate-100 overflow-hidden">
      <Toaster
        position="top-center"
        toastOptions={{
          style: {
            background: "#111827",
            color: "#f1f5f9",
            border: "1px solid rgba(255,255,255,0.1)",
            borderRadius: "12px",
          },
        }}
      />

      {/* Ambient glow */}
      <div className="pointer-events-none absolute -top-32 -left-32 h-96 w-96 rounded-full bg-indigo-600/20 blur-[120px]" />
      <div className="pointer-events-none absolute -bottom-32 -right-32 h-96 w-96 rounded-full bg-blue-600/15 blur-[120px]" />

      <div className="relative w-full max-w-md">
        <div className="rounded-3xl bg-[#111827]/80 backdrop-blur-xl border border-white/10 shadow-[0_24px_80px_rgba(0,0,0,0.6)] p-7 sm:p-9">
          {/* Brand Lockup */}
          <div className="flex flex-col items-center text-center mb-8">
            <div className="h-14 w-14 rounded-2xl bg-gradient-to-br from-indigo-500 to-blue-600 flex items-center justify-center shadow-lg shadow-indigo-500/30 mb-4">
              <FiMessageCircle className="text-white" size={26} />
            </div>
            <span className="text-xs font-semibold uppercase tracking-[0.2em] text-indigo-400 mb-1">
              Let’s Connect
            </span>
            <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
              Welcome back
            </h1>
            <p className="text-sm text-slate-400 mt-1.5">
              Sign in to continue your private conversations
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5 ml-1">
                Gmail Address
              </label>
              <div className="relative">
                <FiMail
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                  size={17}
                />
                <input
                  type="email"
                  autoComplete="email"
                  className="w-full pl-10 pr-4 py-3 rounded-xl bg-[#0b1120]/90 border border-white/10 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/25 outline-none transition"
                  placeholder="you@gmail.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5 ml-1">
                Password
              </label>
              <div className="relative">
                <FiLock
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                  size={17}
                />
                <input
                  type={showPass ? "text" : "password"}
                  autoComplete="current-password"
                  className="w-full pl-10 pr-11 py-3 rounded-xl bg-[#0b1120]/90 border border-white/10 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/25 outline-none transition"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPass(e.target.value)}
                />
                <button
                  type="button"
                  onClick={() => setShowPass(!showPass)}
                  aria-label={showPass ? "Hide password" : "Show password"}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-white transition"
                >
                  {showPass ? <FiEyeOff size={18} /> : <FiEye size={18} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className={`mt-2 w-full py-3.5 rounded-xl font-semibold text-sm text-white shadow-lg shadow-indigo-600/25 flex items-center justify-center gap-2 transition-all ${
                loading
                  ? "bg-indigo-500/60 cursor-not-allowed"
                  : "bg-gradient-to-r from-indigo-500 to-blue-600 hover:from-indigo-400 hover:to-blue-500 active:scale-[0.99]"
              }`}
            >
              {loading ? (
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <>
                  <span>Sign In</span>
                  <FiArrowRight size={17} />
                </>
              )}
            </button>
          </form>

          <div className="mt-6 pt-5 border-t border-white/10 flex flex-col items-center gap-3">
            <p className="text-sm text-slate-400">
              New to Let’s Connect?{" "}
              <button
                type="button"
                onClick={() => nav("/register")}
                className="text-indigo-400 hover:text-indigo-300 font-semibold transition cursor-pointer"
              >
                Create an account
              </button>
            </p>
            <div className="inline-flex items-center gap-1.5 text-[11px] text-slate-500">
              <FiShield size={12} className="text-emerald-400" />
              <span>OTP-verified Gmail accounts & real-time WebSockets</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
