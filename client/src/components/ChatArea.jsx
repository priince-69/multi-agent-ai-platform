import { useEffect } from "react";
import Nav from "./Nav";
import MessageList from "./MessageList";
import ChatInput from "./ChatInput";
import getMessages from "../features/getMessages";
import {
  setArtifacts,
  setMessages,
} from "../redux/messageSlice";

import { useDispatch, useSelector } from "react-redux";

function ChatArea() {
  const { selectedConversation } = useSelector(
    (state) => state.conversation
  );

  const dispatch = useDispatch();

  useEffect(() => {
    let ignore = false;

    const loadMessages = async () => {
      // No conversation selected: clear messages
      if (!selectedConversation?._id) {
        dispatch(setMessages([]));
        dispatch(setArtifacts([]));
        return;
      }

      // New conversation: preserve messages added by ChatInput
      if (selectedConversation.title === "New Chat") {
        return;
      }

      // Existing conversation: clear and load its messages
      dispatch(setMessages([]));
      dispatch(setArtifacts([]));

      try {
        const data = await getMessages(
          selectedConversation._id
        );

        if (ignore) return;

        const loadedMessages = data || [];

        dispatch(setMessages(loadedMessages));

        const latestArtifactMessage = [...loadedMessages]
          .reverse()
          .find(
            (msg) =>
              msg.artifacts && msg.artifacts.length > 0
          );

        dispatch(
          setArtifacts(
            latestArtifactMessage?.artifacts || []
          )
        );
      } catch (error) {
        if (!ignore) {
          console.error("Error loading messages:", error);
        }
      }
    };

    loadMessages();

    return () => {
      ignore = true;
    };
  }, [selectedConversation?._id, dispatch]);

  return (
    <div className="flex-1 flex flex-col min-w-0">
      <Nav />
      <MessageList />
      <ChatInput />
    </div>
  );
}

export default ChatArea;
