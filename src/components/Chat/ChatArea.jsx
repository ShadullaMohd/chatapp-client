import React, { useEffect, useState } from "react";
import api from "../../utils/api";
import MessageBubble from "./MessageBubble";
import { timeAgo } from "../../utils/time";

export default function ChatArea({
  messages,
  loading,
  typingUser,
  username,
  privateTo,
  isOnline,
  sendMessage,
  handleTyping,
  text,
  setText,
  bottomRef,
}) {
  const [lastSeen, setLastSeen] = useState(null);

  useEffect(() => {
    let active = true;
    const fetchLastSeen = async () => {
      try {
        const res = await api.get(
          `/api/users/lastSeen/${encodeURIComponent(privateTo)}`
        );
        if (active) setLastSeen(res.data.last_seen);
      } catch (err) {
        console.error("❌ Error fetching last seen:", err);
      }
    };

    if (privateTo && !isOnline) {
      fetchLastSeen();
    }
    return () => {
      active = false;
    };
  }, [privateTo, isOnline]);

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
      return;
    }
    handleTyping(e);
  };

  return (
    <div className="flex flex-col h-full">
      {/* HEADER */}
      <div className="flex items-center gap-3 bg-[#1e1e2f] p-3 border-b border-gray-700">
        <div className="h-10 w-10 rounded-full bg-gradient-to-r from-indigo-400 to-blue-400 flex items-center justify-center text-base font-bold">
          {privateTo?.charAt(0).toUpperCase()}
        </div>

        <div className="flex flex-col">
          <h2 className="text-lg font-semibold text-white">{privateTo}</h2>
          <p className="text-xs text-gray-400">
            {typingUser === privateTo ? (
              <span className="text-blue-400 italic">typing...</span>
            ) : isOnline ? (
              <span className="text-green-400">Online</span>
            ) : (
              `Last seen ${timeAgo(lastSeen)}`
            )}
          </p>
        </div>
      </div>

      {/* Chat messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-2">
        {loading ? (
          <div className="flex justify-center items-center h-full">
            <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-blue-500" />
          </div>
        ) : (
          messages.map((msg, i) => (
            <MessageBubble
              key={msg.id || msg.clientTempId || i}
              message={msg}
              username={username}
            />
          ))
        )}
        <div ref={bottomRef}></div>
      </div>

      {typingUser === privateTo && (
        <p className="text-xs text-gray-400 italic px-4 py-1">
          {typingUser} is typing...
        </p>
      )}

      {/* Input */}
      <div className="p-3 bg-[#1e1e2f] border-t border-gray-700 flex">
        <input
          type="text"
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            handleTyping();
          }}
          onKeyDown={handleKeyDown}
          placeholder="Type your message..."
          className="flex-1 bg-gray-800 text-white p-2 rounded-lg outline-none"
        />

        <button
          onClick={sendMessage}
          className="ml-2 bg-blue-600 px-4 py-2 rounded-lg hover:bg-blue-700"
        >
          Send
        </button>
      </div>
    </div>
  );
}
