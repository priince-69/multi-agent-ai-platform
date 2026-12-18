
import {
  Coins,
  LogOut,
  Menu,
  MessageSquare,
  PanelLeftIcon,
  PanelRight,
  PenSquare,
  Plus,
  User,
  X,
} from "lucide-react";

import { useState, useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";

import { getConversations } from "../features/getConversations";
import { createConversation } from "../features/createConversation";
import logOut from "../features/logOut";

import {
  addConversation,
  setConversations,
  setSelectedConversation,
} from "../redux/conversationSlice";

import {
  setMessages,
  setArtifacts,
} from "../redux/messageSlice";

import { setUserData } from "../redux/userSlice";

import BillingDrawer from "./BillingDrawer";

function SideBar() {
  const [collapsed, setCollapsed] = useState(false);
  const [imageError, setImageError] = useState(false);
  const [showBilling, setShowBilling] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [creating, setCreating] = useState(false);

  const dispatch = useDispatch();

  const { conversations, selectedConversation } = useSelector(
    (state) => state.conversation
  );

  const { userData } = useSelector((state) => state.user);

  // Clear current chat messages
  const handleNewChat = () => {
    dispatch(setSelectedConversation(null));
    dispatch(setMessages([]));
    dispatch(setArtifacts([]));

    setMobileOpen(false);
  };

  // Create new conversation
  const handleCreateConversation = async () => {
    if (creating) return;

    try {
      setCreating(true);

      const data = await createConversation();

      if (!data?._id) return;

      dispatch(setMessages([]));
      dispatch(setArtifacts([]));

      dispatch(addConversation(data));
      dispatch(setSelectedConversation(data));

      setMobileOpen(false);
    } catch (error) {
      console.error("Conversation creation error:", error);
    } finally {
      setCreating(false);
    }
  };

  // Select existing conversation
  const handleSelectConversation = (conv) => {
    dispatch(setSelectedConversation(conv));
    setMobileOpen(false);
  };

  // Load conversations
  useEffect(() => {
    const getConv = async () => {
      try {
        const data = await getConversations();
        dispatch(setConversations(data || []));
      } catch (error) {
        console.error("Error loading conversations:", error);
      }
    };

    if (userData?._id) {
      getConv();
    }
  }, [userData?._id, dispatch]);

  // User logout
  const handleLogout = async () => {
    await logOut();
    dispatch(setUserData(null));
    dispatch(setSelectedConversation(null));
    dispatch(setMessages([]));
    dispatch(setArtifacts([]));
  };

  // User profile
  const UserProfile = () => (
    <div className="relative shrink-0">
      {userData?.avatar && !imageError ? (
        <img
          className="w-9 h-9 rounded-[10px] object-cover border-2 border-indigo-500/25"
          src={userData.avatar}
          alt="User"
          onError={() => setImageError(true)}
        />
      ) : (
        <div className="w-9 h-9 rounded-[10px] bg-white/6 flex items-center justify-center">
          <User size={18} className="text-slate-400" />
        </div>
      )}
    </div>
  );

  // Collapsed sidebar
  if (collapsed) {
    return (
      <div className="hidden lg:flex flex-col items-center w-14 h-screen bg-[#0d0f14] border-r border-white/6 py-4 gap-1 shrink-0">

        <button
          className="flex items-center justify-center w-9 h-9 rounded-xl text-slate-500 hover:text-slate-200 hover:bg-white/5"
          onClick={() => setCollapsed(false)}
        >
          <PanelRight />
        </button>

        <button
          className="flex items-center justify-center w-9 h-9 rounded-xl text-slate-500 hover:text-slate-200 hover:bg-white/5"
          onClick={handleNewChat}
        >
          <Plus size={17} />
        </button>

        <div className="flex-1 overflow-y-auto px-2 pt-5">
          {conversations.map((conv) => {
            const isActive =
              selectedConversation?._id === conv?._id;

            return (
              <button
                key={conv._id}
                onClick={() => handleSelectConversation(conv)}
                className={`flex items-center justify-center w-9 h-9 mb-1 rounded-lg border ${
                  isActive
                    ? "bg-indigo-500/10 border-indigo-500/30 text-indigo-400"
                    : "bg-transparent border-transparent text-slate-500"
                }`}
              >
                <MessageSquare size={15} />
              </button>
            );
          })}
        </div>

        <UserProfile />
      </div>
    );
  }

  return (
    <>
      {/* Mobile menu button */}
      <button
        className="lg:hidden fixed top-3.5 left-4 z-50 flex items-center justify-center w-8 h-8 rounded-lg bg-[#0d0f14] border border-white/6 text-slate-400"
        onClick={() => setMobileOpen(true)}
      >
        <Menu size={14} />
      </button>

      {/* Mobile overlay */}
      {mobileOpen && (
        <div
          onClick={() => setMobileOpen(false)}
          className="lg:hidden fixed inset-0 z-40 bg-black/50 backdrop-blur-sm"
        />
      )}

      {/* Sidebar */}
      <div
        className={`
          fixed lg:static inset-y-0 left-0 z-50
          w-67.5 h-screen shrink-0
          bg-[#0d0f14] border-r border-white/6
          transition-transform duration-250
          ${
            mobileOpen
              ? "translate-x-0"
              : "-translate-x-full lg:translate-x-0"
          }
        `}
      >
        <div className="flex flex-col h-full">

          {/* Header */}
          <div className="flex items-center gap-2.5 px-4 py-4">

            <div
              className="hidden lg:flex items-center justify-center w-7 h-7 text-slate-500 hover:text-white cursor-pointer"
              onClick={() => setCollapsed(true)}
            >
              <PanelLeftIcon />
            </div>

            <button
              onClick={() => setMobileOpen(false)}
              className="lg:hidden flex items-center justify-center w-7 h-7 text-slate-500"
            >
              <X />
            </button>

            <span className="text-[16px] font-semibold text-slate-100 flex-1">
              CortexAI
            </span>

            <span className="text-[10px] text-indigo-400 bg-indigo-500/10 border border-indigo-500/20 px-2 py-0.5 rounded-full">
              {userData?.plan || "free"}
            </span>

            {/* Create conversation */}
            <button
              onClick={handleCreateConversation}
              disabled={creating}
              className="flex items-center justify-center w-7 h-7 rounded-lg text-slate-500 hover:text-white hover:bg-white/5 disabled:opacity-50"
            >
              <PenSquare size={18} />
            </button>
          </div>

          {/* New Chat */}
          <div className="px-4 pt-4 pb-1">
            <button
              onClick={handleNewChat}
              className="w-full flex items-center justify-center gap-2 text-sm font-medium text-white bg-linear-to-br from-indigo-500 to-violet-700 rounded-xl py-3 hover:opacity-90"
            >
              <Plus size={15} />
              New Chat
            </button>
          </div>

          {/* Recent conversations */}
          <div className="px-5 pt-4 pb-1.5 text-[10.5px] font-semibold uppercase tracking-widest text-slate-600">
            {conversations.length === 0
              ? "No Recent Conversations"
              : "Recents"}
          </div>

          <div className="flex-1 overflow-y-auto px-2.5 pb-2">

            {conversations.map((conv) => {
              const isActive =
                selectedConversation?._id === conv?._id;

              return (
                <button
                  key={conv._id}
                  onClick={() => handleSelectConversation(conv)}
                  className={`w-full flex items-center gap-2.5 mb-0.5 px-3 py-2.5 rounded-[10px] border text-left ${
                    isActive
                      ? "bg-indigo-500/10 border-indigo-500/18"
                      : "bg-transparent border-transparent hover:bg-white/5"
                  }`}
                >
                  <div
                    className={`flex items-center justify-center shrink-0 w-7 h-7 rounded-lg ${
                      isActive
                        ? "bg-indigo-500/15 text-indigo-400"
                        : "bg-white/5 text-slate-500"
                    }`}
                  >
                    <MessageSquare size={12} />
                  </div>

                  <span
                    className={`text-[14px] font-medium truncate ${
                      isActive
                        ? "text-slate-100"
                        : "text-slate-300"
                    }`}
                  >
                    {conv?.title || "New Chat"}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="mx-2.5 h-px bg-white/6" />

          {/* User profile */}
          <div className="px-3.5 py-3.5">
            {userData ? (
              <div className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 hover:bg-white/5">

                <UserProfile />

                <div className="flex-1 min-w-0">
                  <p className="text-[13.5px] font-semibold text-slate-100 truncate">
                    {userData?.name || "user"}
                  </p>

                  <p className="text-[11px] text-slate-600 mt-px">
                    {userData?.plan || "free plan"}
                  </p>
                </div>

                <div className="flex gap-1">

                  <button
                    onClick={() => setShowBilling(true)}
                    className="flex items-center justify-center w-7 h-7 rounded-[7px] text-yellow-600 hover:bg-white/8"
                  >
                    <Coins size={16} />
                  </button>

                  <button
                    onClick={handleLogout}
                    className="flex items-center justify-center w-7 h-7 rounded-[7px] text-slate-600 hover:bg-white/8"
                  >
                    <LogOut size={16} />
                  </button>

                </div>
              </div>
            ) : (
              <button className="w-full flex items-center justify-center gap-2 text-sm text-slate-200 bg-white/5 rounded-xl py-2.5">
                Login
              </button>
            )}
          </div>
        </div>
      </div>

      <BillingDrawer
        open={showBilling}
        onClose={() => setShowBilling(false)}
      />
    </>
  );
}

export default SideBar;
