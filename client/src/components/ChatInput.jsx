
import {
  Code2,
  FileText,
  Globe,
  ImageIcon,
  MessageSquare,
  Mic,
  Paperclip,
  Presentation,
  Send,
  X,
  Zap,
} from "lucide-react";
import { useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";

import sendMessage from "../features/sendMessage";
import { createConversation } from "../features/createConversation";
import { updateConversation } from "../features/updateConversation";

import {
  addMessage,
  setArtifacts,
  setIsLoading,
} from "../redux/messageSlice";

import {
  addConversation,
  setConvTitle,
  setSelectedConversation,
} from "../redux/conversationSlice";

function ChatInput() {
  const [value, setValue] = useState("");
  const [selectedAgent, setSelectedAgent] = useState("Auto");
  const [selectedFile, setSelectedFile] = useState(null);

  const fileRef = useRef(null);
  const dispatch = useDispatch();

  const { selectedConversation } = useSelector(
    (state) => state.conversation
  );

  const { isLoading } = useSelector((state) => state.message);

  const agents = [
    { id: "auto", icon: Zap, label: "Auto" },
    { id: "chat", icon: MessageSquare, label: "Chat" },
    { id: "coding", icon: Code2, label: "Coding" },
    { id: "pdf", icon: FileText, label: "PDF" },
    { id: "ppt", icon: Presentation, label: "PPT" },
    { id: "vision", icon: ImageIcon, label: "Vision" },
    { id: "search", icon: Globe, label: "Search" },
  ];

  const handleSendMessage = async () => {
    const prompt = value.trim();

    if ((!prompt && !selectedFile) || isLoading) return;

    dispatch(setIsLoading(true));

    try {
      let conversation = selectedConversation;

      if (!conversation) {
        const conv = await createConversation();

        if (!conv?._id) {
          throw new Error("Failed to create conversation");
        }

        conversation = conv;

        dispatch(setSelectedConversation(conv));
        dispatch(addConversation(conv));
      }

      if (conversation.title === "New Chat" && prompt) {
        await updateConversation({
          id: conversation._id,
          title: prompt,
        });

        dispatch(
          setConvTitle({
            conversationId: conversation._id,
            title: prompt.slice(0, 40),
          })
        );
      }

      const formData = new FormData();

      formData.append(
        "prompt",
        prompt || "Please analyze this uploaded file."
      );

      formData.append("conversationId", conversation._id);
      formData.append("agent", selectedAgent.toLowerCase());

      if (selectedFile) {
        formData.append("file", selectedFile);
      }

      dispatch(
        addMessage({
          role: "user",
          content: prompt || `Uploaded: ${selectedFile.name}`,
        })
      );

      setValue("");

      const data = await sendMessage(formData);

      if (!data) {
        throw new Error("Server returned an empty response.");
      }

      dispatch(setArtifacts(data.artifacts || []));

      dispatch(
        addMessage({
          role: "assistant",
          content: data.answer || "I couldn't generate a response.",
          images: data.images || [],
        })
      );

      setSelectedFile(null);

      if (fileRef.current) {
        fileRef.current.value = "";
      }
    } catch (error) {
      console.error("Message sending error:", error);

      dispatch(
        addMessage({
          role: "assistant",
          content:
            error?.response?.data?.message ||
            error?.message ||
            "Something went wrong while sending your message.",
        })
      );
    } finally {
      dispatch(setIsLoading(false));
    }
  };

  return (
    <div className="w-full overflow-hidden px-3 md:px-5 py-4 border-t border-white/6 bg-[#0d0f14]">
      <div className="flex flex-col gap-3 bg-white/3 border border-white/[0.07] rounded-2xl px-4 pt-3.5 pb-3">

        {/* Agent Selection */}
        <div className="flex w-full flex-wrap gap-2">
          {agents.map((agent) => {
            const Icon = agent.icon;
            const isActive = selectedAgent === agent.label;

            return (
              <button
                key={agent.id}
                type="button"
                onClick={() => setSelectedAgent(agent.label)}
                disabled={isLoading}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm transition ${
                  isActive
                    ? "bg-white/15 text-white border border-white/20"
                    : "bg-white/5 text-gray-400 border border-transparent hover:bg-white/10 hover:text-white"
                }`}
              >
                <Icon size={15} />
                {agent.label}
              </button>
            );
          })}
        </div>

        {/* Selected File Preview */}
        {selectedFile && (
          <div className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/5 p-3">
            <div className="flex min-w-0 items-center gap-3">
              {selectedFile.type === "application/pdf" ? (
                <FileText className="shrink-0 text-red-400" size={25} />
              ) : selectedFile.type.startsWith("image/") ? (
                <ImageIcon className="shrink-0 text-blue-400" size={25} />
              ) : (
                <FileText className="shrink-0 text-gray-400" size={25} />
              )}

              <div className="min-w-0">
                <p className="truncate text-sm text-white">
                  {selectedFile.name}
                </p>
                <p className="text-xs text-gray-400">
                  {(selectedFile.size / 1024 / 1024).toFixed(2)} MB
                </p>
              </div>
            </div>

            <button
              type="button"
              disabled={isLoading}
              onClick={() => {
                setSelectedFile(null);

                if (fileRef.current) {
                  fileRef.current.value = "";
                }
              }}
              className="shrink-0 rounded-lg p-2 text-gray-400 hover:bg-white/10 hover:text-white"
            >
              <X size={17} />
            </button>
          </div>
        )}

        {/* Message Input */}
        <textarea
          placeholder={
            selectedFile
              ? "Ask something about your file..."
              : "Ask Anything..."
          }
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={(e) => {
            if (
              e.key === "Enter" &&
              !e.shiftKey &&
              !e.nativeEvent.isComposing
            ) {
              e.preventDefault();
              handleSendMessage();
            }
          }}
          disabled={isLoading}
          rows={3}
          className="w-full resize-none bg-transparent text-white placeholder-gray-500 outline-none"
        />

        {/* Bottom Actions */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <input
              type="file"
              accept=".pdf,image/*"
              hidden
              ref={fileRef}
              onChange={(e) => {
                const file = e.target.files?.[0];

                if (file) {
                  setSelectedFile(file);
                }
              }}
            />

            <button
              type="button"
              disabled={isLoading}
              onClick={() => fileRef.current?.click()}
              className="rounded-lg p-2 text-gray-400 hover:bg-white/10 hover:text-white disabled:opacity-50"
              title="Attach PDF or image"
            >
              <Paperclip size={19} />
            </button>

            <button
              type="button"
              className="rounded-lg p-2 text-gray-400 hover:bg-white/10 hover:text-white"
              title="Microphone"
            >
              <Mic size={19} />
            </button>
          </div>

          <button
            type="button"
            disabled={(!value.trim() && !selectedFile) || isLoading}
            onClick={handleSendMessage}
            className="flex items-center justify-center rounded-xl bg-white px-4 py-2 text-black transition hover:bg-gray-200 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {isLoading ? (
              <span className="text-sm">Sending...</span>
            ) : (
              <Send size={18} />
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

export default ChatInput;
