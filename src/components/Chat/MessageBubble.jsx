import { IoCheckmark, IoCheckmarkDone } from "react-icons/io5";

export default function MessageBubble({ message, username }) {
  const isMine = message.from === username;
  const isSystem = message.from === "System";

  const formattedTime = message.time
    ? new Date(message.time).toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      })
    : "";

  if (isSystem) {
    return (
      <div className="flex justify-center my-2">
        <span className="px-3 py-1 rounded-full bg-white/5 border border-white/10 text-slate-400 text-xs">
          {message.text}
        </span>
      </div>
    );
  }

  return (
    <div className={`flex ${isMine ? "justify-end" : "justify-start"}`}>
      <div
        className={`max-w-[78%] sm:max-w-[68%] px-4 py-2.5 shadow-md ${
          isMine
            ? "bg-gradient-to-br from-indigo-500 to-blue-600 text-white rounded-2xl rounded-br-sm shadow-indigo-950/30"
            : "bg-[#1a2234] text-slate-100 border border-white/10 rounded-2xl rounded-bl-sm"
        }`}
      >
        <p className="text-sm leading-relaxed whitespace-pre-wrap break-words">
          {message.text}
        </p>

        <div
          className={`flex items-center justify-end gap-1 mt-1 text-[10px] ${
            isMine ? "text-indigo-100/80" : "text-slate-400"
          }`}
        >
          {formattedTime && <span>{formattedTime}</span>}
          {isMine && (
            <span className="inline-flex items-center">
              {message.seen ? (
                <IoCheckmarkDone size={14} className="text-cyan-200" />
              ) : message.delivered ? (
                <IoCheckmarkDone size={14} className="text-indigo-100/80" />
              ) : (
                <IoCheckmark size={13} className="text-indigo-100/70" />
              )}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
