import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import toast, { Toaster } from "react-hot-toast";
import HeaderBar from "../components/Chat/HeaderBar";
import ChatArea from "../components/Chat/ChatArea";
import AddFriendModal from "../components/Chat/AddFriendModal";
import FriendList from "../components/Chat/FriendsList";
import useChatSocket from "../components/Chat/useChatSocket";
import api from "../utils/api";
import { clearSession } from "../utils/auth";

export default function ChatRoom() {
  const [messagesByFriend, setMessagesByFriend] = useState({});
  const [friends, setFriends] = useState([]);
  const [requests, setRequests] = useState([]);
  const [showAddFriend, setShowAddFriend] = useState(false);
  const [friendEmail, setFriendEmail] = useState("");
  const [privateTo, setPrivateTo] = useState("");
  const [privateUserId, setPrivateUserId] = useState(null);
  const [loadingChat, setLoadingChat] = useState(false);
  const [typingUser, setTypingUser] = useState("");
  const [text, setText] = useState("");
  const [unreadCounts, setUnreadCounts] = useState({});
  const [activeTab, setActiveTab] = useState("friends");

  const navigate = useNavigate();
  const username = localStorage.getItem("username") || "";
  const userId = localStorage.getItem("userId");

  const bottomRef = useRef(null);
  const activeChatRef = useRef(privateTo);
  const lastTypingSentRef = useRef(0);

  useEffect(() => {
    activeChatRef.current = privateTo;
  }, [privateTo]);

  const fetchFriends = useCallback(async () => {
    if (!userId) return;
    try {
      const res = await api.get(`/api/friends/list/${userId}`);
      const unique = Array.isArray(res.data)
        ? res.data.filter(
            (v, i, a) => a.findIndex((t) => t.id === v.id) === i
          )
        : [];
      setFriends(unique);
    } catch (err) {
      console.error("❌ Error fetching friends:", err);
    }
  }, [userId]);

  const fetchRequests = useCallback(async () => {
    if (!userId) return;
    try {
      const res = await api.get(`/api/friends/requests/${userId}`);
      setRequests(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.error("❌ Error fetching requests:", err);
    }
  }, [userId]);

  const handleFriendAccepted = useCallback(
    (fromUsername) => {
      fetchFriends();
      setRequests((prev) =>
        Array.isArray(prev)
          ? prev.filter((r) => r.username !== fromUsername)
          : prev
      );
    },
    [fetchFriends]
  );

  const handleFriendRemoved = useCallback(
    (removedUsername) => {
      fetchFriends();
      setRequests((prev) =>
        Array.isArray(prev)
          ? prev.filter((r) => r.username !== removedUsername)
          : prev
      );
      if (activeChatRef.current === removedUsername) {
        setPrivateTo("");
        setPrivateUserId(null);
        setActiveTab("friends");
      }
    },
    [fetchFriends]
  );

  const sendSeenRef = useRef(null);

  const handleIncomingMessage = useCallback(
    (newMsg) => {
      if (newMsg.type !== "private") return;

      const peerUsername = newMsg.from === username ? newMsg.to : newMsg.from;
      if (!peerUsername) return;

      setMessagesByFriend((prev) => {
        const list = prev[peerUsername] || [];

        // Replace optimistic message if server echoed back our clientTempId
        if (newMsg.clientTempId) {
          const idx = list.findIndex(
            (m) => m.clientTempId === newMsg.clientTempId
          );
          if (idx !== -1) {
            const updated = [...list];
            updated[idx] = { ...updated[idx], ...newMsg, clientTempId: undefined };
            return { ...prev, [peerUsername]: updated };
          }
        }

        if (newMsg.id && list.some((m) => m.id === newMsg.id)) {
          return prev;
        }

        return { ...prev, [peerUsername]: [...list, newMsg] };
      });

      if (!newMsg.isHistory && newMsg.from !== username) {
        if (activeChatRef.current === newMsg.from) {
          if (newMsg.fromId) {
            sendSeenRef.current?.(newMsg.fromId);
          }
        } else {
          setUnreadCounts((prev) => ({
            ...prev,
            [newMsg.from]: (prev[newMsg.from] || 0) + 1,
          }));
        }
      }
    },
    [username]
  );

  const handleDelivered = useCallback(({ messageId }) => {
    if (!messageId) return;
    setMessagesByFriend((prev) => {
      let changed = false;
      const next = {};
      for (const [peer, list] of Object.entries(prev)) {
        next[peer] = list.map((m) => {
          if (m.id === messageId && !m.delivered) {
            changed = true;
            return { ...m, delivered: true };
          }
          return m;
        });
      }
      return changed ? next : prev;
    });
  }, []);

  const handleSeen = useCallback(({ from, messageIds }) => {
    if (!from) return;
    setMessagesByFriend((prev) => {
      const list = prev[from];
      if (!list) return prev;
      const idSet = Array.isArray(messageIds) ? new Set(messageIds) : null;
      return {
        ...prev,
        [from]: list.map((m) => {
          if (m.from === username && (!idSet || !m.id || idSet.has(m.id))) {
            return { ...m, delivered: true, seen: true };
          }
          return m;
        }),
      };
    });
  }, [username]);

  const { safeSend, sendSeen, onlineUsers } = useChatSocket(username, {
    onMessage: handleIncomingMessage,
    setTypingUser,
    setRequests,
    onFriendAccepted: handleFriendAccepted,
    onFriendRemoved: handleFriendRemoved,
    onDelivered: handleDelivered,
    onSeen: handleSeen,
  });

  useEffect(() => {
    sendSeenRef.current = sendSeen;
  }, [sendSeen]);

  const currentMessages = privateTo ? messagesByFriend[privateTo] || [] : [];

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [currentMessages.length, privateTo]);

  useEffect(() => {
    if (!userId) return;
    fetchFriends();
    fetchRequests();
  }, [userId, fetchFriends, fetchRequests]);

  const fetchChatHistory = async (friend) => {
    if (!friend?.id || !friend?.username) return;
    try {
      setLoadingChat(true);
      setPrivateUserId(friend.id);
      setPrivateTo(friend.username);
      setUnreadCounts((prev) => ({ ...prev, [friend.username]: 0 }));
      setActiveTab("chat");

      const res = await api.get(`/api/chat/history/${friend.id}`);
      const data = res.data;
      const formatted = Array.isArray(data?.messages)
        ? data.messages.map((m) => ({
            id: m.id,
            from: m.sender_name,
            fromId: m.sender_id,
            to: m.receiver_name,
            toId: m.receiver_id,
            text: m.content,
            time: new Date(m.created_at).toISOString(),
            delivered: m.delivered,
            seen: m.seen,
            type: "private",
            isHistory: true,
          }))
        : [];

      setMessagesByFriend((prev) => ({
        ...prev,
        [friend.username]: formatted,
      }));
      sendSeen(friend.id);
    } catch (err) {
      console.error("❌ Error loading chat history:", err);
      toast.error(err.response?.data?.message || "Failed to load chat history");
    } finally {
      setLoadingChat(false);
    }
  };

  const handleAddFriend = async () => {
    const trimmed = friendEmail.trim().toLowerCase();
    if (!trimmed) return toast.error("Enter valid email");
    try {
      await api.post("/api/friends/add", {
        receiverEmail: trimmed,
      });
      toast.success("✅ Friend request sent!");
      setShowAddFriend(false);
      setFriendEmail("");
    } catch (err) {
      toast.error(
        err.response?.data?.message || "Failed to send friend request"
      );
    }
  };

  const handleAccept = async (id) => {
    if (!id) {
      await fetchRequests();
      return;
    }
    try {
      await api.post(`/api/friends/accept/${id}`);
      await Promise.all([fetchFriends(), fetchRequests()]);
      toast.success("🎉 Friend request accepted!");
    } catch {
      toast.error("Failed to accept request");
    }
  };

  const handleReject = async (id) => {
    if (!id) {
      await fetchRequests();
      return;
    }
    try {
      await api.post(`/api/friends/reject/${id}`);
      fetchRequests();
      toast.success("🚫 Friend request rejected.");
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to reject request");
    }
  };

  const handleUnfriend = async (friendId) => {
    try {
      await api.delete(`/api/friends/remove/${userId}/${friendId}`);
      if (privateUserId === friendId) {
        setPrivateTo("");
        setPrivateUserId(null);
        setActiveTab("friends");
      }
      fetchFriends();
      toast.success("🗑️ Unfriended successfully.");
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to unfriend");
    }
  };

  const sendMessage = () => {
    const trimmed = text.trim();
    if (!trimmed) return;
    if (!privateTo) {
      toast.error("Please select a friend to start chatting privately.");
      return;
    }

    const clientTempId = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const optimisticMessage = {
      clientTempId,
      from: username,
      to: privateTo,
      text: trimmed,
      time: new Date().toISOString(),
      type: "private",
      delivered: false,
      seen: false,
      isHistory: false,
    };

    setMessagesByFriend((prev) => ({
      ...prev,
      [privateTo]: [...(prev[privateTo] || []), optimisticMessage],
    }));

    safeSend({
      type: "private",
      to: privateTo,
      text: trimmed,
      clientTempId,
    });

    setText("");
  };

  const handleTyping = () => {
    if (!privateTo) return;
    const now = Date.now();
    if (now - lastTypingSentRef.current < 800) return;
    lastTypingSentRef.current = now;
    safeSend({
      type: "typing",
      to: privateTo,
    });
  };

  const handleLogout = () => {
    clearSession();
    navigate("/", { replace: true });
  };

  return (
    <div className="flex flex-col h-screen bg-gradient-to-b from-[#1e1e2f] to-[#2d2d44] text-white">
      <Toaster position="top-center" />
      <HeaderBar
        username={username}
        requests={requests}
        onLogout={handleLogout}
        onNotifications={fetchRequests}
        onAddFriend={() => setShowAddFriend(true)}
        onAcceptRequest={handleAccept}
        onRejectRequest={handleReject}
      />

      {/* MOBILE NAVIGATION */}
      <div className="md:hidden flex justify-around items-center bg-[#1e1e2f] border-b border-gray-700 py-2 z-40">
        <button
          className={`text-sm font-semibold ${
            activeTab === "friends" ? "text-blue-400" : "text-gray-300"
          }`}
          onClick={() => setActiveTab("friends")}
        >
          👥 Friends
        </button>
        <button
          className={`text-sm font-semibold ${
            activeTab === "requests" ? "text-blue-400" : "text-gray-300"
          }`}
          onClick={() => setActiveTab("requests")}
        >
          🔔 Requests {requests.length > 0 ? `(${requests.length})` : ""}
        </button>
        <button
          className={`text-sm font-semibold ${
            activeTab === "chat" ? "text-blue-400" : "text-gray-300"
          }`}
          onClick={() => setActiveTab("chat")}
        >
          💬 Chat
        </button>
        <button
          className="text-sm font-semibold text-blue-400"
          onClick={() => setShowAddFriend(true)}
        >
          ➕ Add
        </button>
      </div>

      {/* MAIN CONTENT */}
      <div className="flex flex-1 overflow-hidden bg-[#0f172a] text-white">
        {/* FRIENDS SIDEBAR */}
        <div
          className="hidden md:flex flex-col w-72 bg-gradient-to-b from-[#1e1e2f] to-[#2b2b44]
                     border-r border-gray-700 shadow-2xl rounded-r-3xl p-5 m-3 overflow-y-auto"
        >
          <h2 className="text-lg font-semibold mb-3 flex items-center justify-between">
            Friends
            <button
              onClick={() => setShowAddFriend(true)}
              className="text-blue-400 text-sm hover:text-blue-300"
            >
              + Add
            </button>
          </h2>

          <FriendList
            friends={friends}
            privateTo={privateTo}
            unreadCounts={unreadCounts}
            onlineUsers={onlineUsers}
            fetchChatHistory={fetchChatHistory}
            handleUnfriend={handleUnfriend}
          />
        </div>

        {/* CHAT AREA */}
        <div className="flex-1 flex flex-col bg-[#141826] rounded-l-3xl shadow-xl m-3 overflow-hidden">
          {activeTab === "friends" && (
            <div className="p-4 overflow-y-auto">
              <h2 className="text-lg font-semibold mb-4 text-blue-400">
                Friends List
              </h2>
              <FriendList
                friends={friends}
                privateTo={privateTo}
                unreadCounts={unreadCounts}
                onlineUsers={onlineUsers}
                fetchChatHistory={fetchChatHistory}
                handleUnfriend={handleUnfriend}
              />
            </div>
          )}

          {activeTab === "requests" && (
            <div className="p-4 overflow-y-auto">
              <h2 className="text-lg font-semibold mb-4 text-blue-400">
                Friend Requests
              </h2>
              {requests.length === 0 ? (
                <p className="text-gray-400 text-sm">No pending requests.</p>
              ) : (
                requests.map((r) => (
                  <div
                    key={r.id || r.username}
                    className="flex justify-between items-center bg-[#22223a] rounded-lg px-3 py-2 mb-2"
                  >
                    <span className="text-sm">{r.username}</span>
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleAccept(r.id)}
                        className="bg-green-600 text-xs px-2 py-1 rounded hover:bg-green-700"
                      >
                        Accept
                      </button>
                      <button
                        onClick={() => handleReject(r.id)}
                        className="bg-red-600 text-xs px-2 py-1 rounded hover:bg-red-700"
                      >
                        Reject
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {activeTab === "chat" && !privateTo && (
            <div className="flex flex-col items-center justify-center flex-1 text-gray-400">
              <span className="text-4xl mb-3">💬</span>
              <p className="text-lg">Select a friend to start chatting privately.</p>
            </div>
          )}

          {activeTab === "chat" && privateTo && (
            <ChatArea
              messages={currentMessages}
              loading={loadingChat}
              typingUser={typingUser}
              username={username}
              privateTo={privateTo}
              isOnline={onlineUsers.includes(privateTo)}
              sendMessage={sendMessage}
              handleTyping={handleTyping}
              text={text}
              setText={setText}
              bottomRef={bottomRef}
            />
          )}
        </div>
      </div>

      {showAddFriend && (
        <AddFriendModal
          friendEmail={friendEmail}
          setFriendEmail={setFriendEmail}
          handleAddFriend={handleAddFriend}
          onClose={() => setShowAddFriend(false)}
        />
      )}
    </div>
  );
}
