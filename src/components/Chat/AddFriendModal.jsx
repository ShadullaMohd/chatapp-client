import { useEffect, useState } from "react";
import { FiMail, FiUserPlus, FiX } from "react-icons/fi";

export default function AddFriendModal({
  friendEmail,
  setFriendEmail,
  handleAddFriend,
  onClose,
}) {
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const onSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    try {
      await handleAddFriend();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 flex items-center justify-center backdrop-blur-md bg-black/60 px-4 z-50"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md bg-[#111827] text-white rounded-3xl p-6 sm:p-7 shadow-2xl border border-white/10"
      >
        <div className="flex items-start justify-between mb-5">
          <div className="flex items-center gap-3">
            <div className="h-11 w-11 rounded-2xl bg-indigo-500/15 border border-indigo-500/30 text-indigo-400 flex items-center justify-center">
              <FiUserPlus size={20} />
            </div>
            <div>
              <h3 className="text-lg font-bold text-white">Add a Friend</h3>
              <p className="text-xs text-slate-400">
                Send an invite using their registered Gmail
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition cursor-pointer"
          >
            <FiX size={18} />
          </button>
        </div>

        <form onSubmit={onSubmit} className="space-y-4">
          <div className="relative">
            <FiMail
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
              size={16}
            />
            <input
              type="email"
              autoFocus
              placeholder="friend@gmail.com"
              className="w-full pl-10 pr-4 py-3 rounded-xl bg-[#0b1120] border border-white/10 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/25 outline-none text-sm text-white placeholder-slate-500 transition"
              value={friendEmail}
              onChange={(e) => setFriendEmail(e.target.value)}
            />
          </div>

          <div className="flex justify-end gap-2.5 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-sm font-medium text-slate-300 transition cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-indigo-500 to-blue-600 hover:from-indigo-400 hover:to-blue-500 text-sm font-semibold text-white shadow-lg shadow-indigo-600/20 transition cursor-pointer disabled:opacity-60"
            >
              {submitting ? "Sending..." : "Send Request"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
