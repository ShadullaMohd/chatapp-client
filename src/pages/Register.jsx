import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import toast, { Toaster } from "react-hot-toast";
import {
  FiArrowLeft,
  FiArrowRight,
  FiCheckCircle,
  FiEye,
  FiEyeOff,
  FiLock,
  FiMail,
  FiMessageCircle,
  FiRefreshCw,
  FiUser,
} from "react-icons/fi";
import api from "../utils/api";
import { isTokenValid } from "../utils/auth";

export default function Register() {
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [otp, setOtp] = useState("");
  const [timer, setTimer] = useState(0);
  const [step, setStep] = useState("register");

  const [showPass, setShowPass] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const [loadingRegister, setLoadingRegister] = useState(false);
  const [loadingVerify, setLoadingVerify] = useState(false);
  const [loadingResend, setLoadingResend] = useState(false);

  const timerRef = useRef(null);
  const nav = useNavigate();

  useEffect(() => {
    if (isTokenValid(localStorage.getItem("token"))) {
      nav("/chat", { replace: true });
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [nav]);

  const startTimer = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    setTimer(30);
    timerRef.current = setInterval(() => {
      setTimer((prev) => {
        if (prev <= 1) {
          clearInterval(timerRef.current);
          timerRef.current = null;
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    const trimmedUser = username.trim();
    const trimmedEmail = email.trim().toLowerCase();

    if (!trimmedUser || !trimmedEmail || !password || !confirm) {
      return toast.error("Please fill all fields.");
    }
    if (!trimmedEmail.endsWith("@gmail.com")) {
      return toast.error("Only Gmail accounts are allowed.");
    }
    if (password !== confirm) {
      return toast.error("Passwords do not match.");
    }

    setLoadingRegister(true);

    try {
      await api.post("/api/auth/register", {
        username: trimmedUser,
        password,
        email: trimmedEmail,
      });

      toast.success("OTP sent to your Gmail!");
      setStep("verify");
      startTimer();
    } catch (err) {
      toast.error(err.response?.data?.message || "Registration failed");
    } finally {
      setLoadingRegister(false);
    }
  };

  const resendOtp = async () => {
    setLoadingResend(true);
    try {
      await api.post("/api/auth/send-otp", {
        email: email.trim().toLowerCase(),
      });
      toast.success("New OTP sent to your Gmail.");
      startTimer();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to resend OTP");
    } finally {
      setLoadingResend(false);
    }
  };

  const handleVerify = async (e) => {
    e.preventDefault();
    if (!otp.trim()) return toast.error("Enter the OTP sent to your email.");

    setLoadingVerify(true);

    try {
      await api.post("/api/auth/verify-otp", {
        email: email.trim().toLowerCase(),
        otp: otp.trim(),
      });
      toast.success("Email verified! You can now sign in.");
      nav("/", { replace: true });
    } catch (err) {
      toast.error(err.response?.data?.message || "OTP verification failed");
    } finally {
      setLoadingVerify(false);
    }
  };

  const passwordsMatch = confirm.length > 0 && password === confirm;
  const passwordsMismatch = confirm.length > 0 && password !== confirm;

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
      <div className="pointer-events-none absolute -top-32 -right-32 h-96 w-96 rounded-full bg-indigo-600/20 blur-[120px]" />
      <div className="pointer-events-none absolute -bottom-32 -left-32 h-96 w-96 rounded-full bg-cyan-600/15 blur-[120px]" />

      <div className="relative w-full max-w-md">
        <div className="rounded-3xl bg-[#111827]/80 backdrop-blur-xl border border-white/10 shadow-[0_24px_80px_rgba(0,0,0,0.6)] p-7 sm:p-9">
          {/* Brand + Step Progress */}
          <div className="flex flex-col items-center text-center mb-6">
            <div className="h-12 w-12 rounded-2xl bg-gradient-to-br from-indigo-500 to-blue-600 flex items-center justify-center shadow-lg shadow-indigo-500/30 mb-3">
              <FiMessageCircle className="text-white" size={22} />
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
              {step === "register" ? "Create account" : "Verify your Gmail"}
            </h1>
            <p className="text-sm text-slate-400 mt-1">
              {step === "register"
                ? "Set up your Let’s Connect profile in seconds"
                : "We sent a 6-digit code to your inbox"}
            </p>

            {/* Step Indicator */}
            <div className="flex items-center gap-2 mt-4">
              <span
                className={`px-2.5 py-1 rounded-full text-[11px] font-semibold ${
                  step === "register"
                    ? "bg-indigo-500/20 text-indigo-300 border border-indigo-500/40"
                    : "bg-emerald-500/15 text-emerald-300 border border-emerald-500/30"
                }`}
              >
                1. Details
              </span>
              <span className="h-px w-6 bg-white/15" />
              <span
                className={`px-2.5 py-1 rounded-full text-[11px] font-semibold ${
                  step === "verify"
                    ? "bg-indigo-500/20 text-indigo-300 border border-indigo-500/40"
                    : "bg-white/5 text-slate-500 border border-white/10"
                }`}
              >
                2. Verify OTP
              </span>
            </div>
          </div>

          {step === "register" && (
            <form onSubmit={handleRegister} className="space-y-3.5">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5 ml-1">
                  Username
                </label>
                <div className="relative">
                  <FiUser
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                    size={16}
                  />
                  <input
                    className="w-full pl-10 pr-4 py-3 rounded-xl bg-[#0b1120]/90 border border-white/10 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/25 outline-none transition"
                    placeholder="Choose a display username"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5 mx-1">
                  <label className="text-xs font-medium text-slate-300">
                    Gmail Address
                  </label>
                  <span className="text-[11px] text-slate-500">@gmail.com only</span>
                </div>
                <div className="relative">
                  <FiMail
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                    size={16}
                  />
                  <input
                    type="email"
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
                    size={16}
                  />
                  <input
                    type={showPass ? "text" : "password"}
                    className="w-full pl-10 pr-11 py-3 rounded-xl bg-[#0b1120]/90 border border-white/10 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/25 outline-none transition"
                    placeholder="Create a password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass(!showPass)}
                    aria-label={showPass ? "Hide password" : "Show password"}
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-white transition"
                  >
                    {showPass ? <FiEyeOff size={17} /> : <FiEye size={17} />}
                  </button>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5 mx-1">
                  <label className="text-xs font-medium text-slate-300">
                    Confirm Password
                  </label>
                  {passwordsMatch && (
                    <span className="text-[11px] text-emerald-400 font-medium">
                      Matches
                    </span>
                  )}
                  {passwordsMismatch && (
                    <span className="text-[11px] text-rose-400 font-medium">
                      Doesn’t match
                    </span>
                  )}
                </div>
                <div className="relative">
                  <FiLock
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                    size={16}
                  />
                  <input
                    type={showConfirm ? "text" : "password"}
                    className={`w-full pl-10 pr-11 py-3 rounded-xl bg-[#0b1120]/90 border text-sm text-white placeholder-slate-500 focus:ring-2 outline-none transition ${
                      passwordsMismatch
                        ? "border-rose-500/60 focus:border-rose-500 focus:ring-rose-500/20"
                        : "border-white/10 focus:border-indigo-500 focus:ring-indigo-500/25"
                    }`}
                    placeholder="Repeat password"
                    value={confirm}
                    onChange={(e) => setConfirm(e.target.value)}
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirm(!showConfirm)}
                    aria-label={showConfirm ? "Hide password" : "Show password"}
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-white transition"
                  >
                    {showConfirm ? <FiEyeOff size={17} /> : <FiEye size={17} />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loadingRegister}
                className={`mt-2 w-full py-3.5 rounded-xl font-semibold text-sm text-white shadow-lg shadow-indigo-600/25 flex items-center justify-center gap-2 transition-all ${
                  loadingRegister
                    ? "bg-indigo-500/60 cursor-not-allowed"
                    : "bg-gradient-to-r from-indigo-500 to-blue-600 hover:from-indigo-400 hover:to-blue-500 active:scale-[0.99]"
                }`}
              >
                {loadingRegister ? (
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  <>
                    <span>Continue & Send OTP</span>
                    <FiArrowRight size={17} />
                  </>
                )}
              </button>

              <p className="text-sm text-slate-400 text-center pt-3 border-t border-white/10 mt-5">
                Already have an account?{" "}
                <button
                  type="button"
                  onClick={() => nav("/")}
                  className="text-indigo-400 hover:text-indigo-300 font-semibold transition cursor-pointer"
                >
                  Sign in
                </button>
              </p>
            </form>
          )}

          {step === "verify" && (
            <form onSubmit={handleVerify} className="space-y-4">
              <div className="rounded-xl bg-indigo-500/10 border border-indigo-500/25 px-4 py-3 text-center">
                <p className="text-xs text-slate-300">
                  Verification code sent to
                </p>
                <p className="text-sm font-semibold text-indigo-300 truncate mt-0.5">
                  {email.trim().toLowerCase()}
                </p>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5 ml-1">
                  6-Digit OTP Code
                </label>
                <input
                  inputMode="numeric"
                  maxLength={6}
                  className="w-full py-3.5 px-4 rounded-xl bg-[#0b1120]/90 border border-white/10 text-center text-2xl font-bold tracking-[0.45em] text-white placeholder-slate-600 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/25 outline-none transition"
                  placeholder="••••••"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value)}
                />
              </div>

              <button
                type="submit"
                disabled={loadingVerify}
                className={`w-full py-3.5 rounded-xl font-semibold text-sm text-white shadow-lg shadow-emerald-600/20 flex items-center justify-center gap-2 transition-all ${
                  loadingVerify
                    ? "bg-emerald-500/60 cursor-not-allowed"
                    : "bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 active:scale-[0.99]"
                }`}
              >
                {loadingVerify ? (
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  <>
                    <FiCheckCircle size={17} />
                    <span>Verify & Activate Account</span>
                  </>
                )}
              </button>

              <div className="flex items-center justify-between pt-2 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setOtp("");
                    setStep("register");
                  }}
                  className="inline-flex items-center gap-1.5 text-slate-400 hover:text-white transition cursor-pointer"
                >
                  <FiArrowLeft size={14} />
                  <span>Edit details</span>
                </button>

                <button
                  type="button"
                  onClick={resendOtp}
                  disabled={timer > 0 || loadingResend}
                  className={`inline-flex items-center gap-1.5 font-semibold transition ${
                    timer > 0 || loadingResend
                      ? "text-slate-500 cursor-not-allowed"
                      : "text-indigo-400 hover:text-indigo-300 cursor-pointer"
                  }`}
                >
                  <FiRefreshCw
                    size={13}
                    className={loadingResend ? "animate-spin" : ""}
                  />
                  <span>
                    {timer > 0 ? `Resend in ${timer}s` : "Resend OTP"}
                  </span>
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
