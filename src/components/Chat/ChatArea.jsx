import React, { useEffect, useState } from "react";
import { FiArrowLeft, FiMessageSquare, FiSend } from "react-icons/fi";
import api from "../../utils/api";
import MessageBubble from "./MessageBubble";
import { formatDateLabel, timeAgo } from "../../utils/time";
import { getAvatarGradient } from "../../utils/avatar";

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
  onBack,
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

  let lastDateStr = "";

  return (
    <div className="flex flex-col h-full">
      {/* Chat Header */}
      <div className="flex items-center justify-between bg-[#0f1629]/90 backdrop-blur-md px-4 sm:px-6 py-3.5 border-b border-white/10">
        <div className="flex items-center gap-3 min-w-0">
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              className="md:hidden p-2 -ml-2 rounded-xl text-slate-300 hover:text-white hover:bg-white/10 transition cursor-pointer"
              aria-label="Back to friends"
            >
              <FiArrowLeft size={19} />
            </button>
          )}

          <div className="relative shrink-0">
            <div
              className={`h-10 w-10 rounded-full bg-gradient-to-br ${getAvatarGradient(
                privateTo
              )} flex items-center justify-center text-base font-bold text-white shadow`}
            >
              {privateTo?.charAt(0).toUpperCase()}
            </div>
            <span
              className={`absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-[#0f1629] ${
                isOnline ? "bg-emerald-400" : "bg-slate-500"
              }`}
            />
          </div>

          <div className="flex flex-col min-w-0">
            <h2 className="text-base font-bold text-white truncate">
              {privateTo}
            </h2>
            <p className="text-xs truncate">
              {typingUser === privateTo ? (
                <span className="text-indigo-400 font-medium">typing...</span>
              ) : isOnline ? (
                <span className="text-emerald-400 font-medium">Online</span>
              ) : (
                <span className="text-slate-400">
                  Last seen {timeAgo(lastSeen)}
                </span>
              )}
            </p>
          </div>
        </div>
      </div>

      {/* Chat Messages */}
      <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-5 space-y-2.5 chat-canvas-bg">
        {loading ? (
          <div className="flex justify-center items-center h-full">
            <div className="animate-spin rounded-full h-8 w-8 border-2 border-indigo-500 border-t-transparent" />
          </div>
        ) : messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center px-4">
            <div className="h-12 w-12 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 flex items-center justify-center mb-3">
              <FiMessageSquare size={22} />
            </div>
            <p className="text-sm font-semibold text-slate-200">
              Start chatting with {privateTo}
            </p>
            <p className="text-xs text-slate-400 mt-1">
              Say hello below—messages appear here in real time.
            </p>
          </div>
        ) : (
          messages.map((msg, i) => {
            const dateLabel = formatDateLabel(msg.time);
            const showDate = dateLabel && dateLabel !== lastDateStr;
            if (dateLabel) lastDateStr = dateLabel;

            return (
              <React.Fragment key={msg.id || msg.clientTempId || i}>
                {showDate && (
                  <div className="flex justify-center my-3">
                    <span className="px-3 py-1 rounded-full bg-[#111827]/90 border border-white/10 text-[11px] font-medium text-slate-400 shadow-sm">
                      {dateLabel}
                    </span>
                  </div>
                )}
                <MessageBubble message={msg} username={username} />
              </React.Fragment>
            );
          })
        )}

        {typingUser === privateTo && (
          <div className="flex justify-start pt-1">
            <div className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-2xl rounded-bl-sm bg-[#1a2234] border border-white/10">
              <span className="h-1.5 w-1.5 rounded-full bg-slate-400 typing-dot-1" />
              <span className="h-1.5 w-1.5 rounded-full bg-slate-400 typing-dot-2" />
              <span className="h-1.5 w-1.5 rounded-full bg-slate-400 typing-dot-3" />
            </div>
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* Composer */}
      <div className="px-4 sm:px-6 py-3.5 bg-[#0f1629]/95 border-t border-white/10">
        <div className="flex items-center gap-2.5 bg-[#131c31] border border-white/10 focus-within:border-indigo-500/60 focus-within:ring-2 focus-within:ring-indigo-500/20 rounded-2xl px-3.5 py-2 transition">
          <input
            type="text"
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              handleTyping();
            }}
            onKeyDown={handleKeyDown}
            placeholder={`Message ${privateTo}...`}
            className="flex-1 bg-transparent text-sm text-white placeholder-slate-400 outline-none py-1"
          />

          <button
            type="button"
            onClick={sendMessage}
            disabled={!text.trim()}
            aria-label="Send message"
            className="h-9 w-9 rounded-xl bg-gradient-to-r from-indigo-500 to-blue-600 hover:from-indigo-400 hover:to-blue-500 disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center text-white shadow-md shadow-indigo-600/20 transition cursor-pointer shrink-0"
          >
            <FiSend size={16} />
          </button>
        </div>
      </div>
    </div>
  );
}
