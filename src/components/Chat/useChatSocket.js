import { useCallback, useEffect, useRef, useState } from "react";

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL;

export default function useChatSocket(
  username,
  {
    onMessage,
    setTypingUser,
    setRequests,
    onFriendAccepted,
    onFriendRemoved,
    onDelivered,
    onSeen,
  } = {}
) {
  const socketRef = useRef(null);
  const reconnectTimerRef = useRef(null);
  const typingTimerRef = useRef(null);
  const pendingQueueRef = useRef([]);
  const receivedMessageIdsRef = useRef(new Set());

  const callbacksRef = useRef({
    onMessage,
    setTypingUser,
    setRequests,
    onFriendAccepted,
    onFriendRemoved,
    onDelivered,
    onSeen,
  });

  useEffect(() => {
    callbacksRef.current = {
      onMessage,
      setTypingUser,
      setRequests,
      onFriendAccepted,
      onFriendRemoved,
      onDelivered,
      onSeen,
    };
  }, [
    onMessage,
    setTypingUser,
    setRequests,
    onFriendAccepted,
    onFriendRemoved,
    onDelivered,
    onSeen,
  ]);

  const [socketReady, setSocketReady] = useState(false);
  const [onlineUsers, setOnlineUsers] = useState([]);

  useEffect(() => {
    if (!username || !SOCKET_URL) return;

    let isUnmounted = false;

    const connect = () => {
      if (isUnmounted) return;
      const token = localStorage.getItem("token");
      if (!token) return;

      const wsUrl = `${SOCKET_URL}?token=${encodeURIComponent(token)}`;
      const ws = new WebSocket(wsUrl);
      socketRef.current = ws;

      ws.onopen = () => {
        if (isUnmounted) {
          ws.close();
          return;
        }
        console.log("✅ WebSocket connected");
        setSocketReady(true);

        while (pendingQueueRef.current.length > 0 && ws.readyState === WebSocket.OPEN) {
          const payload = pendingQueueRef.current.shift();
          ws.send(JSON.stringify(payload));
        }
      };

      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          const cbs = callbacksRef.current;

          if (data.type === "private" && data.id) {
            if (receivedMessageIdsRef.current.has(data.id)) return;
            receivedMessageIdsRef.current.add(data.id);
          }

          switch (data.type) {
            case "history":
              if (Array.isArray(data.messages)) {
                data.messages.forEach((m) => {
                  cbs.onMessage?.({
                    id: m.id,
                    from: m.sender_name,
                    text: m.content,
                    to: m.receiver_id,
                    time: new Date(m.created_at).toISOString(),
                    type: m.receiver_id ? "private" : "chat",
                    isHistory: true,
                    delivered: m.delivered,
                    seen: m.seen,
                  });
                });
              }
              break;

            case "private":
              cbs.onMessage?.({
                id: data.id,
                clientTempId: data.clientTempId || null,
                from: data.from,
                fromId: data.fromId,
                to: data.to,
                toId: data.toId,
                text: data.text,
                time: data.time || new Date().toISOString(),
                type: "private",
                isHistory: data.isHistory ?? false,
                delivered: data.delivered ?? false,
                seen: data.seen ?? false,
              });

              if (data.id && data.from !== username && ws.readyState === WebSocket.OPEN) {
                ws.send(
                  JSON.stringify({
                    type: "delivered",
                    messageId: data.id,
                  })
                );
              }

              if (
                data.from &&
                data.from !== username &&
                document.visibilityState === "hidden" &&
                !data.isHistory &&
                "Notification" in window &&
                Notification.permission === "granted"
              ) {
                new Notification(`💬 New message from ${data.from}`, {
                  body: data.text,
                });
              }
              break;

            case "chat":
              cbs.onMessage?.({
                id: data.id,
                from: data.from,
                text: data.text,
                time: data.time || new Date().toISOString(),
                type: "chat",
                isHistory: false,
              });
              break;

            case "typing":
              if (data.user && data.user !== username) {
                cbs.setTypingUser?.(data.user);
                if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
                typingTimerRef.current = setTimeout(() => {
                  callbacksRef.current.setTypingUser?.("");
                }, 1500);
              }
              break;

            case "status":
              if (Array.isArray(data.users)) {
                setOnlineUsers(data.users);
              }
              break;

            case "delivered":
              cbs.onDelivered?.(data);
              break;

            case "seen":
              cbs.onSeen?.(data);
              break;

            case "friend_request":
              cbs.setRequests?.((prev) => {
                const existing = Array.isArray(prev) ? prev : [];
                const reqUser = data.username || data.from;
                if (existing.some((r) => r.id === data.id || r.username === reqUser)) {
                  return existing;
                }
                return [
                  ...existing,
                  {
                    id: data.id,
                    username: reqUser,
                    email: data.email,
                    message: data.message,
                  },
                ];
              });

              if ("Notification" in window && Notification.permission === "granted") {
                new Notification("🔔 Friend Request", {
                  body: `${data.from} sent you a friend request!`,
                });
              }
              break;

            case "friend_accepted":
              cbs.onFriendAccepted?.(data.from);
              if ("Notification" in window && Notification.permission === "granted") {
                new Notification("👥 New Friend Added", {
                  body: `${data.from} accepted your request!`,
                });
              }
              break;

            case "friend_removed":
              cbs.onFriendRemoved?.(data.friendUsername || data.from);
              if ("Notification" in window && Notification.permission === "granted") {
                new Notification("🚫 Friend Removed", {
                  body: data.message,
                });
              }
              break;

            case "error":
              console.warn("⚠️ WebSocket error payload:", data.message);
              break;

            default:
              console.warn("⚠️ Unknown WebSocket type:", data);
          }
        } catch (err) {
          console.error("❌ WS message error:", err);
        }
      };

      ws.onclose = () => {
        setSocketReady(false);
        if (isUnmounted) return;
        console.log("❌ WebSocket disconnected, retrying in 3s...");
        reconnectTimerRef.current = setTimeout(connect, 3000);
      };

      ws.onerror = (err) => {
        console.error("WebSocket error:", err);
      };
    };

    connect();

    return () => {
      isUnmounted = true;
      if (reconnectTimerRef.current) clearTimeout(reconnectTimerRef.current);
      if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
      if (socketRef.current) {
        socketRef.current.onclose = null;
        socketRef.current.close();
      }
      setSocketReady(false);
    };
  }, [username]);

  const safeSend = useCallback((payload) => {
    const ws = socketRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(payload));
    } else {
      pendingQueueRef.current.push(payload);
    }
  }, []);

  const sendSeen = useCallback(
    (peerId) => {
      if (!peerId) return;
      safeSend({
        type: "seen",
        peerId,
      });
    },
    [safeSend]
  );

  useEffect(() => {
    if ("Notification" in window && Notification.permission === "default") {
      Notification.requestPermission();
    }
  }, []);

  return {
    socket: socketReady ? socketRef.current : null,
    isConnected: socketReady,
    safeSend,
    sendSeen,
    onlineUsers,
  };
}
