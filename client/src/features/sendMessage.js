
import api from "../../utils/axios";

async function sendMessage(payload) {
  try {
    const { data } = await api.post("/api/agent/chat", payload);
    return data;
  } catch (error) {
    console.error(
      "Send Message API Error:",
      error.response?.data || error.message || error
    );

    // Preserve backend error so ChatInput can display it.
    throw error;
  }
}

export default sendMessage;
