import { useState, useRef, useEffect } from "react";
import {
  FiBell,
  FiCheck,
  FiLogOut,
  FiMessageCircle,
  FiUserPlus,
  FiX,
} from "react-icons/fi";
import { getAvatarGradient } from "../../utils/avatar";

export default function HeaderBar({
  username,
  requests,
  isConnected,
  onLogout,
  onNotifications,
  onAddFriend,
  onAcceptRequest,
  onRejectRequest,
}) {
  const [showRequests, setShowRequests] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setShowRequests(false);
      }
    };
    document.addEventListener("click", handleClickOutside);
    return () => document.removeEventListener("click", handleClickOutside);
  }, []);

  return (
    <header className="bg-[#0d1424]/90 backdrop-blur-xl border-b border-white/10 px-4 sm:px-6 py-3 text-white sticky top-0 z-30">
      <div
        className="flex justify-between items-center relative max-w-[1600px] mx-auto"
        ref={dropdownRef}
      >
        {/* Brand */}
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-indigo-500 to-blue-600 flex items-center justify-center shadow-md shadow-indigo-500/25">
            <FiMessageCircle size={18} className="text-white" />
          </div>
          <div className="flex flex-col">
            <div className="flex items-center gap-2">
              <h2 className="font-bold text-lg tracking-tight text-white select-none leading-none">
                Let’s Connect
              </h2>
              <span
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold border ${
                  isConnected
                    ? "bg-emerald-500/10 text-emerald-300 border-emerald-500/25"
                    : "bg-amber-500/10 text-amber-300 border-amber-500/25"
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    isConnected ? "bg-emerald-400 animate-pulse" : "bg-amber-400"
                  }`}
                />
                {isConnected ? "Live" : "Syncing"}
              </span>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2.5 sm:gap-3">
          {onAddFriend && (
            <button
              onClick={onAddFriend}
              className="inline-flex items-center gap-1.5 bg-indigo-500/15 hover:bg-indigo-500/25 text-indigo-300 border border-indigo-500/30 px-3 py-1.5 rounded-xl text-xs sm:text-sm font-semibold transition cursor-pointer"
            >
              <FiUserPlus size={15} />
              <span className="hidden sm:inline">Add Friend</span>
            </button>
          )}

          {/* Desktop Notification Bell */}
          <div className="relative hidden md:block">
            <button
              className="relative p-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-slate-200 transition cursor-pointer"
              title="Friend Requests"
              onClick={async () => {
                await onNotifications();
                setShowRequests((prev) => !prev);
              }}
            >
              <FiBell size={17} />
              {requests.length > 0 && (
                <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 bg-rose-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center shadow">
                  {requests.length}
                </span>
              )}
            </button>

            {showRequests && (
              <div className="absolute right-0 mt-2.5 w-80 bg-[#111827] text-white rounded-2xl shadow-2xl border border-white/10 z-40 overflow-hidden">
                <div className="flex items-center justify-between px-4 py-3 border-b border-white/10">
                  <h4 className="text-sm font-semibold text-white">
                    Friend Requests
                  </h4>
                  <span className="text-xs text-slate-400">
                    {requests.length} pending
                  </span>
                </div>

                {requests.length > 0 ? (
                  <div className="max-h-72 overflow-y-auto divide-y divide-white/5">
                    {requests.map((r) => (
                      <div
                        key={r.id || r.username}
                        className="flex justify-between items-center px-4 py-3 text-sm hover:bg-white/5 transition"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div
                            className={`h-8 w-8 rounded-full bg-gradient-to-br ${getAvatarGradient(
                              r.username
                            )} flex items-center justify-center text-xs font-bold shrink-0`}
                          >
                            {r.username?.charAt(0).toUpperCase()}
                          </div>
                          <span className="truncate font-medium text-slate-100">
                            {r.username}
                          </span>
                        </div>

                        <div className="flex gap-1.5 shrink-0 ml-2">
                          <button
                            onClick={() => onAcceptRequest(r.id)}
                            className="p-1.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/30 transition cursor-pointer"
                            title="Accept"
                          >
                            <FiCheck size={14} />
                          </button>

                          <button
                            onClick={() => onRejectRequest(r.id)}
                            className="p-1.5 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 border border-rose-500/30 transition cursor-pointer"
                            title="Reject"
                          >
                            <FiX size={14} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-6 text-slate-400 text-sm">
                    No pending friend requests.
                  </div>
                )}
              </div>
            )}
          </div>

          {/* User Pill */}
          <div className="flex items-center gap-2 pl-2 pr-3 py-1 rounded-full bg-white/5 border border-white/10">
            <div
              className={`h-6 w-6 rounded-full bg-gradient-to-br ${getAvatarGradient(
                username
              )} flex items-center justify-center text-[11px] font-bold`}
            >
              {username?.charAt(0).toUpperCase()}
            </div>
            <span className="font-medium text-xs sm:text-sm text-slate-200 truncate max-w-[90px] sm:max-w-[140px]">
              {username}
            </span>
          </div>

          {/* Logout */}
          <button
            onClick={onLogout}
            title="Sign out"
            className="inline-flex items-center gap-1.5 bg-white/5 hover:bg-rose-500/20 text-slate-300 hover:text-rose-300 border border-white/10 hover:border-rose-500/30 px-2.5 sm:px-3 py-1.5 rounded-xl font-medium text-xs sm:text-sm transition cursor-pointer"
          >
            <FiLogOut size={15} />
            <span className="hidden sm:inline">Logout</span>
          </button>
        </div>
      </div>
    </header>
  );
}
