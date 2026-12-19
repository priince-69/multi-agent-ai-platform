
import axios from "axios";
import { uploadToS3 } from "../utils/uploadToS3.js";
import { getFromS3 } from "../utils/getFromS3.js";
import { deductCredits } from "../utils/deductCredits.js";
import { checkAgentLimit } from "../config/agentlimit.js";

export const visionAgent = async (state) => {
  try {
    console.log("[Vision Agent] Started");

    await checkAgentLimit(state.userId, "image");

    const accountId = process.env.CLOUDFLARE_ACCOUNT_ID;
    const apiToken = process.env.CLOUDFLARE_API_TOKEN;

    if (!accountId || !apiToken) {
      throw new Error("Cloudflare credentials missing in .env");
    }

    // Get original user prompt
    const lastMessage =
      state.messages?.[state.messages.length - 1];

    const originalPrompt =
      typeof lastMessage === "string"
        ? lastMessage
        : lastMessage?.content ||
          state.input ||
          state.userInput ||
          state.prompt;

    if (
      !originalPrompt ||
      typeof originalPrompt !== "string" ||
      !originalPrompt.trim()
    ) {
      throw new Error("Please provide an image description.");
    }

    const prompt = originalPrompt.trim();

    console.log("[Vision Agent] Original prompt:", prompt);

    const endpoint =
      `https://api.cloudflare.com/client/v4/accounts/${accountId}` +
      `/ai/run/@cf/black-forest-labs/flux-1-schnell`;

    console.log("[Vision Agent] Generating image");

    const response = await axios.post(
      endpoint,
      {
        prompt: prompt.slice(0, 2048),
        steps: 4,
      },
      {
        headers: {
          Authorization: `Bearer ${apiToken}`,
          "Content-Type": "application/json",
        },
        timeout: 120000,
      }
    );

    const base64Image = response.data?.result?.image;

    if (!base64Image) {
      throw new Error("Cloudflare did not return an image.");
    }

    const buffer = Buffer.from(base64Image, "base64");

    if (!buffer.length) {
      throw new Error("Generated image is empty.");
    }

    const filename = `image-${Date.now()}.jpg`;

    console.log("[Vision Agent] Uploading image to S3");

    await uploadToS3(filename, buffer, "image/jpeg");

    // Separate preview and download URLs
    const previewUrl = await getFromS3(
      filename,
      24 * 60,
      "inline"
    );

    const downloadUrl = await getFromS3(
      filename,
      24 * 60,
      "attachment"
    );

    await deductCredits(state.userId, "vision");

    console.log("[Vision Agent] Image generated successfully");

    return {
      ...state,
      aiResponse: `
## Image Generated Successfully!

**Prompt:** ${prompt}

![Generated Image](${previewUrl})

[Download Image](${downloadUrl})
      `,
    };
  } catch (error) {
    console.error(
      "[Vision Agent Error]",
      error.response?.data || error.message
    );

    return {
      ...state,
      aiResponse:
        error.response?.data?.errors?.[0]?.message ||
        error.message ||
        "Image generation failed.",
    };
  }
};
