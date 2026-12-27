import React, { useEffect, useState } from "react";
import api from "../../utils/api";
import { timeAgo } from "../../utils/time";

export default function FriendList({
  friends,
  privateTo,
  unreadCounts,
  onlineUsers,
  fetchChatHistory,
  handleUnfriend,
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

  return (
    <div className="flex flex-col">
      {friends.length === 0 ? (
        <p className="text-gray-400 text-sm text-center mt-3">No friends yet.</p>
      ) : (
        friends.map((f) => {
          const isActive = privateTo === f.username;
          const unread = unreadCounts[f.username] || 0;
          const isOnline = onlineUsers?.includes(f.username);

          return (
            <div
              key={f.id}
              onClick={() => fetchChatHistory(f)}
              className={`flex items-center justify-between p-3 rounded-xl cursor-pointer transition-all mb-2 ${
                isActive
                  ? "bg-blue-600/70 text-white shadow-md"
                  : "bg-[#252547] hover:bg-[#333366]"
              }`}
            >
              <div className="flex items-center gap-3">
                <div className="h-8 w-8 rounded-full bg-gradient-to-r from-indigo-400 to-blue-400 flex items-center justify-center text-sm font-bold">
                  {f.username.charAt(0).toUpperCase()}
                </div>

                <div className="flex flex-col">
                  <span className="text-sm font-medium flex items-center gap-2">
                    {f.username}
                    {isOnline ? (
                      <span
                        className="h-2.5 w-2.5 bg-green-500 rounded-full animate-pulse"
                        title="Online"
                      ></span>
                    ) : (
                      <span
                        className="h-2.5 w-2.5 bg-gray-500 rounded-full"
                        title="Offline"
                      ></span>
                    )}
                  </span>

                  <span className="text-xs text-gray-400">
                    {isOnline ? "Online" : `Last seen ${timeAgo(lastSeenMap[f.id])}`}
                  </span>

                  {unread > 0 && (
                    <div className="flex items-center gap-1 mt-1">
                      <span className="text-yellow-400 text-xs">🔔</span>
                      <span className="text-xs bg-red-500 text-white px-1.5 py-0.5 rounded-full">
                        {unread}
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {handleUnfriend && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    openConfirm(f);
                  }}
                  className="text-xs text-red-400 hover:text-red-500 ml-2"
                  title="Unfriend"
                >
                  🗑️
                </button>
              )}
            </div>
          );
        })
      )}

      {showConfirm && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50">
          <div className="bg-[#1e1e2f] p-6 rounded-xl shadow-lg border border-gray-600 w-80">
            <h2 className="text-lg font-semibold text-white mb-3">
              Confirm Unfriend
            </h2>

            <p className="text-gray-300 mb-5">
              Do you really want to unfriend{" "}
              <span className="text-blue-400 font-bold">
                {selectedFriend?.username}
              </span>
              ?
            </p>

            <div className="flex justify-end gap-3">
              <button
                onClick={() => setShowConfirm(false)}
                className="px-4 py-2 rounded-lg bg-gray-600 text-white hover:bg-gray-700"
              >
                Cancel
              </button>

              <button
                onClick={confirmUnfriend}
                className="px-4 py-2 rounded-lg bg-red-600 text-white hover:bg-red-700"
              >
                Yes, Unfriend
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
