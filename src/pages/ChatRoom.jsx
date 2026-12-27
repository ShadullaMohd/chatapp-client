import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import toast, { Toaster } from "react-hot-toast";
import {
  FiBell,
  FiCheck,
  FiMessageCircle,
  FiSearch,
  FiUserPlus,
  FiUsers,
  FiX,
} from "react-icons/fi";
import HeaderBar from "../components/Chat/HeaderBar";
import ChatArea from "../components/Chat/ChatArea";
import AddFriendModal from "../components/Chat/AddFriendModal";
import FriendList from "../components/Chat/FriendsList";
import useChatSocket from "../components/Chat/useChatSocket";
import api from "../utils/api";
import { clearSession } from "../utils/auth";
import { getAvatarGradient } from "../utils/avatar";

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
  const [sidebarTab, setSidebarTab] = useState("friends");
  const [searchQuery, setSearchQuery] = useState("");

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

  const handleSeen = useCallback(
    ({ from, messageIds }) => {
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
    },
    [username]
  );

  const { isConnected, safeSend, sendSeen, onlineUsers } = useChatSocket(
    username,
    {
      onMessage: handleIncomingMessage,
      setTypingUser,
      setRequests,
      onFriendAccepted: handleFriendAccepted,
      onFriendRemoved: handleFriendRemoved,
      onDelivered: handleDelivered,
      onSeen: handleSeen,
    }
  );

  useEffect(() => {
    sendSeenRef.current = sendSeen;
  }, [sendSeen]);

  const currentMessages = privateTo ? messagesByFriend[privateTo] || [] : [];

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [currentMessages.length, privateTo, typingUser]);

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
      toast.success("Friend request sent!");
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
      toast.success("Friend request accepted!");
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
      toast.success("Friend request rejected.");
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
      toast.success("Friend removed.");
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

  const renderRequestsList = () =>
    requests.length === 0 ? (
      <div className="flex flex-col items-center text-center py-10 px-4">
        <div className="h-12 w-12 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center text-slate-400 mb-3">
          <FiBell size={20} />
        </div>
        <p className="text-sm font-medium text-slate-200">No pending requests</p>
        <p className="text-xs text-slate-400 mt-1">
          Incoming invites will appear here live.
        </p>
      </div>
    ) : (
      <div className="space-y-2">
        {requests.map((r) => (
          <div
            key={r.id || r.username}
            className="flex justify-between items-center bg-white/[0.04] border border-white/10 rounded-2xl px-3.5 py-3"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div
                className={`h-9 w-9 rounded-full bg-gradient-to-br ${getAvatarGradient(
                  r.username
                )} flex items-center justify-center text-xs font-bold shrink-0`}
              >
                {r.username?.charAt(0).toUpperCase()}
              </div>
              <span className="text-sm font-medium text-white truncate">
                {r.username}
              </span>
            </div>
            <div className="flex gap-1.5 shrink-0 ml-2">
              <button
                onClick={() => handleAccept(r.id)}
                className="p-2 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/30 text-emerald-300 transition cursor-pointer"
                title="Accept"
              >
                <FiCheck size={14} />
              </button>
              <button
                onClick={() => handleReject(r.id)}
                className="p-2 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 border border-rose-500/30 text-rose-300 transition cursor-pointer"
                title="Reject"
              >
                <FiX size={14} />
              </button>
            </div>
          </div>
        ))}
      </div>
    );

  return (
    <div className="flex flex-col h-screen bg-[#090d16] text-slate-100">
      <Toaster
        position="top-center"
        toastOptions={{
          style: {
            background: "#111827",
            color: "#f1f5f9",
            border: "1px solid rgba(255,255,255,0.1)",
            borderRadius: "12px",
          },
        }}
      />

      <HeaderBar
        username={username}
        requests={requests}
        isConnected={isConnected}
        onLogout={handleLogout}
        onNotifications={fetchRequests}
        onAddFriend={() => setShowAddFriend(true)}
        onAcceptRequest={handleAccept}
        onRejectRequest={handleReject}
      />

      {/* MOBILE NAVIGATION (hidden when inside an active mobile chat) */}
      {!(activeTab === "chat" && privateTo) && (
        <div className="md:hidden flex items-center gap-2 px-3 py-2.5 bg-[#0d1424] border-b border-white/10">
          <button
            className={`flex-1 py-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition ${
              activeTab === "friends"
                ? "bg-indigo-500/20 text-indigo-300 border border-indigo-500/30"
                : "text-slate-400 hover:text-white"
            }`}
            onClick={() => setActiveTab("friends")}
          >
            <FiUsers size={14} />
            <span>Friends ({friends.length})</span>
          </button>

          <button
            className={`flex-1 py-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition ${
              activeTab === "requests"
                ? "bg-indigo-500/20 text-indigo-300 border border-indigo-500/30"
                : "text-slate-400 hover:text-white"
            }`}
            onClick={() => setActiveTab("requests")}
          >
            <FiBell size={14} />
            <span>
              Requests {requests.length > 0 ? `(${requests.length})` : ""}
            </span>
          </button>
        </div>
      )}

      {/* MAIN WORKSPACE */}
      <div className="flex flex-1 overflow-hidden max-w-[1600px] w-full mx-auto md:p-3 md:gap-3">
        {/* DESKTOP SIDEBAR */}
        <aside className="hidden md:flex flex-col w-80 lg:w-[340px] bg-[#0f1629]/90 border border-white/10 rounded-3xl overflow-hidden shadow-2xl">
          <div className="p-4 border-b border-white/10 space-y-3">
            {/* Sidebar Segmented Switch */}
            <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#090d16] border border-white/5">
              <button
                onClick={() => setSidebarTab("friends")}
                className={`py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                  sidebarTab === "friends"
                    ? "bg-[#1a2234] text-white shadow"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                Chats ({friends.length})
              </button>
              <button
                onClick={() => setSidebarTab("requests")}
                className={`py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer flex items-center justify-center gap-1.5 ${
                  sidebarTab === "requests"
                    ? "bg-[#1a2234] text-white shadow"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                <span>Requests</span>
                {requests.length > 0 && (
                  <span className="px-1.5 py-0.2 rounded-full bg-rose-500 text-white text-[10px]">
                    {requests.length}
                  </span>
                )}
              </button>
            </div>

            {sidebarTab === "friends" && (
              <div className="relative">
                <FiSearch
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"
                  size={15}
                />
                <input
                  type="text"
                  placeholder="Search conversations..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 rounded-xl bg-[#090d16] border border-white/10 text-xs text-white placeholder-slate-500 focus:border-indigo-500/60 outline-none transition"
                />
              </div>
            )}
          </div>

          <div className="flex-1 overflow-y-auto p-3">
            {sidebarTab === "friends" ? (
              <FriendList
                friends={friends}
                privateTo={privateTo}
                unreadCounts={unreadCounts}
                onlineUsers={onlineUsers}
                searchQuery={searchQuery}
                fetchChatHistory={fetchChatHistory}
                handleUnfriend={handleUnfriend}
                onAddFriend={() => setShowAddFriend(true)}
              />
            ) : (
              renderRequestsList()
            )}
          </div>
        </aside>

        {/* MAIN STAGE */}
        <main className="flex-1 flex flex-col bg-[#0f1629]/80 md:border md:border-white/10 md:rounded-3xl overflow-hidden shadow-2xl">
          {/* Mobile Friends View */}
          {activeTab === "friends" && (
            <div className="md:hidden flex-1 overflow-y-auto p-3 space-y-3">
              <div className="relative">
                <FiSearch
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"
                  size={15}
                />
                <input
                  type="text"
                  placeholder="Search conversations..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-[#090d16] border border-white/10 text-sm text-white placeholder-slate-500 focus:border-indigo-500/60 outline-none transition"
                />
              </div>

              <FriendList
                friends={friends}
                privateTo={privateTo}
                unreadCounts={unreadCounts}
                onlineUsers={onlineUsers}
                searchQuery={searchQuery}
                fetchChatHistory={fetchChatHistory}
                handleUnfriend={handleUnfriend}
                onAddFriend={() => setShowAddFriend(true)}
              />
            </div>
          )}

          {/* Mobile Requests View */}
          {activeTab === "requests" && (
            <div className="md:hidden flex-1 overflow-y-auto p-4">
              {renderRequestsList()}
            </div>
          )}

          {/* Desktop Empty Stage (or Mobile Chat Empty) */}
          {!privateTo && (
            <div
              className={`${
                activeTab === "chat" ? "flex" : "hidden md:flex"
              } flex-col items-center justify-center flex-1 text-center px-6 chat-canvas-bg`}
            >
              <div className="h-16 w-16 rounded-3xl bg-gradient-to-br from-indigo-500/20 to-blue-600/20 border border-indigo-500/30 flex items-center justify-center text-indigo-400 mb-5 shadow-lg shadow-indigo-950/30">
                <FiMessageCircle size={30} />
              </div>
              <h3 className="text-xl font-bold text-white">
                {friends.length === 0
                  ? "Welcome to Let’s Connect"
                  : "Select a conversation"}
              </h3>
              <p className="text-sm text-slate-400 max-w-sm mt-2 mb-6">
                {friends.length === 0
                  ? "Send a friend request using a friend's Gmail address to start messaging in real time."
                  : "Pick a friend from the sidebar to view your history and send live messages."}
              </p>
              <button
                onClick={() => setShowAddFriend(true)}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-indigo-500 to-blue-600 hover:from-indigo-400 hover:to-blue-500 text-sm font-semibold text-white shadow-lg shadow-indigo-600/25 transition cursor-pointer"
              >
                <FiUserPlus size={16} />
                <span>Add a Friend</span>
              </button>
            </div>
          )}

          {/* Active Chat View */}
          {privateTo && (
            <div
              className={`${
                activeTab === "chat" ? "flex" : "hidden md:flex"
              } flex-col flex-1 h-full`}
            >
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
                onBack={() => {
                  setPrivateTo("");
                  setPrivateUserId(null);
                  setActiveTab("friends");
                }}
              />
            </div>
          )}
        </main>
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
