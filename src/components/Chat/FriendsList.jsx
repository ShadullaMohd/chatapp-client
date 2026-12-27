import React, { useEffect, useState } from "react";
import { FiTrash2, FiUserPlus, FiUsers } from "react-icons/fi";
import api from "../../utils/api";
import { timeAgo } from "../../utils/time";
import { getAvatarGradient } from "../../utils/avatar";

export default function FriendList({
  friends,
  privateTo,
  unreadCounts,
  onlineUsers,
  searchQuery = "",
  fetchChatHistory,
  handleUnfriend,
  onAddFriend,
}) {
  const [lastSeenMap, setLastSeenMap] = useState({});
  const [showConfirm, setShowConfirm] = useState(false);
  const [selectedFriend, setSelectedFriend] = useState(null);

  useEffect(() => {
    let active = true;

    async function loadLastSeen() {
      try {
        const results = await Promise.all(
          friends.map((f) =>
            api
              .get(`/api/users/lastSeen/${encodeURIComponent(f.username)}`)
              .then((res) => ({ id: f.id, last_seen: res.data.last_seen }))
              .catch(() => ({ id: f.id, last_seen: null }))
          )
        );

        if (!active) return;
        const map = {};
        results.forEach((r) => {
          map[r.id] = r.last_seen;
        });
        setLastSeenMap(map);
      } catch (err) {
        console.error("❌ Failed to fetch last seen info:", err);
      }
    }

    if (friends.length > 0) loadLastSeen();
    return () => {
      active = false;
    };
  }, [friends, onlineUsers]);

  const openConfirm = (friend) => {
    setSelectedFriend(friend);
    setShowConfirm(true);
  };

  const confirmUnfriend = () => {
    if (selectedFriend) {
      handleUnfriend(selectedFriend.id);
    }
    setShowConfirm(false);
  };

  const filteredFriends = friends.filter((f) =>
    f.username.toLowerCase().includes(searchQuery.trim().toLowerCase())
  );

  return (
    <div className="flex flex-col space-y-1.5">
      {friends.length === 0 ? (
        <div className="flex flex-col items-center text-center py-10 px-4">
          <div className="h-12 w-12 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center text-slate-400 mb-3">
            <FiUsers size={22} />
          </div>
          <p className="text-sm font-medium text-slate-200">No friends yet</p>
          <p className="text-xs text-slate-400 mt-1 mb-4">
            Add someone by their Gmail to start chatting.
          </p>
          {onAddFriend && (
            <button
              onClick={onAddFriend}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-500/20 hover:bg-indigo-500/30 border border-indigo-500/30 text-indigo-300 text-xs font-semibold transition cursor-pointer"
            >
              <FiUserPlus size={14} />
              <span>Add Friend</span>
            </button>
          )}
        </div>
      ) : filteredFriends.length === 0 ? (
        <p className="text-slate-400 text-xs text-center py-8">
          No friends match &ldquo;{searchQuery}&rdquo;
        </p>
      ) : (
        filteredFriends.map((f) => {
          const isActive = privateTo === f.username;
          const unread = unreadCounts[f.username] || 0;
          const isOnline = onlineUsers?.includes(f.username);

          return (
            <div
              key={f.id}
              onClick={() => fetchChatHistory(f)}
              className={`group flex items-center justify-between p-3 rounded-2xl cursor-pointer transition-all border ${
                isActive
                  ? "bg-indigo-600/20 border-indigo-500/40 shadow-sm"
                  : "bg-transparent hover:bg-white/[0.04] border-transparent hover:border-white/5"
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="relative shrink-0">
                  <div
                    className={`h-10 w-10 rounded-full bg-gradient-to-br ${getAvatarGradient(
                      f.username
                    )} flex items-center justify-center text-sm font-bold text-white shadow`}
                  >
                    {f.username.charAt(0).toUpperCase()}
                  </div>
                  <span
                    className={`absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-[#0f1629] ${
                      isOnline ? "bg-emerald-400" : "bg-slate-500"
                    }`}
                    title={isOnline ? "Online" : "Offline"}
                  />
                </div>

                <div className="flex flex-col min-w-0">
                  <span className="text-sm font-semibold text-white truncate">
                    {f.username}
                  </span>
                  <span
                    className={`text-xs truncate ${
                      isOnline ? "text-emerald-400" : "text-slate-400"
                    }`}
                  >
                    {isOnline
                      ? "Active now"
                      : `Last seen ${timeAgo(lastSeenMap[f.id])}`}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0 ml-2">
                {unread > 0 && (
                  <span className="min-w-[20px] h-5 px-1.5 bg-indigo-500 text-white text-[11px] font-bold rounded-full flex items-center justify-center shadow">
                    {unread}
                  </span>
                )}

                {handleUnfriend && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      openConfirm(f);
                    }}
                    className="p-1.5 rounded-lg text-slate-500 opacity-70 sm:opacity-0 group-hover:opacity-100 hover:text-rose-400 hover:bg-rose-500/10 transition cursor-pointer"
                    title="Unfriend"
                  >
                    <FiTrash2 size={14} />
                  </button>
                )}
              </div>
            </div>
          );
        })
      )}

      {showConfirm && (
        <div
          onClick={() => setShowConfirm(false)}
          className="fixed inset-0 bg-black/60 backdrop-blur-md flex items-center justify-center px-4 z-50"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-[#111827] p-6 rounded-3xl shadow-2xl border border-white/10 w-full max-w-sm"
          >
            <h2 className="text-lg font-bold text-white mb-2">
              Remove Friend
            </h2>

            <p className="text-sm text-slate-300 mb-6">
              Are you sure you want to unfriend{" "}
              <span className="text-indigo-300 font-semibold">
                {selectedFriend?.username}
              </span>
              ?
            </p>

            <div className="flex justify-end gap-2.5">
              <button
                onClick={() => setShowConfirm(false)}
                className="px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-sm font-medium text-slate-300 transition cursor-pointer"
              >
                Cancel
              </button>

              <button
                onClick={confirmUnfriend}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-sm font-semibold text-white transition cursor-pointer"
              >
                Unfriend
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
