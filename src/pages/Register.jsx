import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import toast, { Toaster } from "react-hot-toast";
import { FiEye, FiEyeOff } from "react-icons/fi";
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

  const handleRegister = async () => {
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

      toast.success("✅ OTP sent to your email. Please verify it.");
      setStep("verify");
      startTimer();
    } catch (err) {
      toast.error(err.response?.data?.message || "Registration failed");
    } finally {
      setLoadingRegister(false);
    }
  };

  const resendOtp = async () => {
    try {
      await api.post("/api/auth/send-otp", {
        email: email.trim().toLowerCase(),
      });
      toast.success("🔁 New OTP sent to your email.");
      startTimer();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to resend OTP");
    }
  };

  const handleVerify = async () => {
    if (!otp.trim()) return toast.error("Enter the OTP sent to your email.");

    setLoadingVerify(true);

    try {
      await api.post("/api/auth/verify-otp", {
        email: email.trim().toLowerCase(),
        otp: otp.trim(),
      });
      toast.success("🎉 Email verified successfully! You can now log in.");
      nav("/", { replace: true });
    } catch (err) {
      toast.error(err.response?.data?.message || "OTP verification failed");
    } finally {
      setLoadingVerify(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-b from-[#1e1e2f] to-[#2b2b44] px-4 text-white">
      <Toaster position="top-center" />

      <div className="w-full max-w-md bg-[#141826] rounded-2xl shadow-2xl border border-gray-700 p-8">
        <h1 className="text-3xl font-extrabold text-center text-blue-400 mb-6 tracking-wide">
          {step === "register" ? "Create Account 🚀" : "Verify OTP 🔐"}
        </h1>

        {step === "register" && (
          <>
            <div className="space-y-4">
              <input
                className="w-full p-3 rounded-lg bg-[#252547] border border-gray-600 text-gray-100 placeholder-gray-400 focus:ring-2 focus:ring-blue-500 outline-none"
                placeholder="Username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
              />

              <input
                type="email"
                className="w-full p-3 rounded-lg bg-[#252547] border border-gray-600 text-gray-100 placeholder-gray-400 focus:ring-2 focus:ring-blue-500 outline-none"
                placeholder="Gmail address"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />

              <div className="relative">
                <input
                  type={showPass ? "text" : "password"}
                  className="w-full p-3 rounded-lg bg-[#252547] border border-gray-600 text-gray-100 placeholder-gray-400 focus:ring-2 focus:ring-blue-500 outline-none"
                  placeholder="Password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <span
                  className="absolute right-3 top-3 cursor-pointer text-gray-300 hover:text-white"
                  onClick={() => setShowPass(!showPass)}
                >
                  {showPass ? <FiEyeOff size={20} /> : <FiEye size={20} />}
                </span>
              </div>

              <div className="relative">
                <input
                  type={showConfirm ? "text" : "password"}
                  className="w-full p-3 rounded-lg bg-[#252547] border border-gray-600 text-gray-100 placeholder-gray-400 focus:ring-2 focus:ring-blue-500 outline-none"
                  placeholder="Confirm Password"
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                />
                <span
                  className="absolute right-3 top-3 cursor-pointer text-gray-300 hover:text-white"
                  onClick={() => setShowConfirm(!showConfirm)}
                >
                  {showConfirm ? <FiEyeOff size={20} /> : <FiEye size={20} />}
                </span>
              </div>
            </div>

            <button
              onClick={handleRegister}
              disabled={loadingRegister}
              className={`mt-6 w-full py-3 rounded-lg font-semibold shadow-md transition-all duration-300 ${
                loadingRegister
                  ? "bg-blue-400 cursor-not-allowed"
                  : "bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700"
              }`}
            >
              {loadingRegister ? (
                <div className="w-5 h-5 mx-auto border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              ) : (
                "Register & Send OTP"
              )}
            </button>

            <p
              className="text-blue-400 text-center mt-5 cursor-pointer hover:underline"
              onClick={() => nav("/")}
            >
              Back to Login
            </p>
          </>
        )}

        {step === "verify" && (
          <>
            <p className="text-gray-400 text-center mb-3">
              Enter the OTP sent to <b className="text-blue-300">{email}</b>
            </p>

            <div className="flex gap-2">
              <input
                className="flex-1 p-3 rounded-lg bg-[#252547] border border-gray-600 text-gray-100 placeholder-gray-400 focus:ring-2 focus:ring-blue-500 outline-none"
                placeholder="Enter 6-digit OTP"
                value={otp}
                onChange={(e) => setOtp(e.target.value)}
              />

              <button
                onClick={resendOtp}
                disabled={timer > 0}
                className={`px-4 rounded-lg font-semibold transition-all ${
                  timer > 0
                    ? "bg-gray-600 text-gray-300 cursor-not-allowed"
                    : "bg-blue-600 hover:bg-blue-700 text-white"
                }`}
              >
                {timer > 0 ? `Resend (${timer}s)` : "Resend OTP"}
              </button>
            </div>

            <button
              onClick={handleVerify}
              disabled={loadingVerify}
              className={`mt-6 w-full py-3 rounded-lg font-semibold shadow-md transition-all duration-300 ${
                loadingVerify
                  ? "bg-purple-400 cursor-not-allowed"
                  : "bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700"
              }`}
            >
              {loadingVerify ? (
                <div className="w-5 h-5 mx-auto border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              ) : (
                "Verify OTP"
              )}
            </button>

            <p
              className="text-blue-400 text-center mt-5 cursor-pointer hover:underline"
              onClick={() => {
                setOtp("");
                setStep("register");
              }}
            >
              Back to Register
            </p>
          </>
        )}
      </div>
    </div>
  );
}
