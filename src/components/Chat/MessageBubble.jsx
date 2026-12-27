export default function MessageBubble({ message, username }) {
  const isMine = message.from === username;
  const isSystem = message.from === "System";

  const formattedTime = message.time
    ? new Date(message.time).toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      })
    : "";

  return (
    <div
      className={`flex ${
        isSystem ? "justify-center" : isMine ? "justify-end" : "justify-start"
      } transition-all`}
    >
      <div
        className={`max-w-md px-3 py-2 rounded-2xl shadow-sm ${
          isSystem
            ? "bg-gray-700 text-gray-300 text-center text-sm"
            : isMine
            ? "bg-blue-600 text-white"
            : "bg-gray-700 text-gray-100"
        }`}
      >
        <p className="whitespace-pre-wrap break-words">{message.text}</p>
        {!isSystem && (
          <div className="flex items-center justify-end gap-1 mt-1 text-[10px] opacity-75">
            {formattedTime && <span>{formattedTime}</span>}
            {isMine && (
              <span className={message.seen ? "text-cyan-200 font-bold" : ""}>
                {message.seen ? "✓✓" : message.delivered ? "✓✓" : "✓"}
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
