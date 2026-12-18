
import { checkAgentLimit } from "../config/agentlimit.js";
import { getModel } from "../config/llmModels.js";
import { deductCredits } from "../utils/deductCredits.js";
import { uploadToS3 } from "../utils/uploadToS3.js";
import {generatePpt} from "../utils/generatePpt.js";
import { getFromS3 } from "../utils/getFromS3.js";

export const pptAgent = async (state) => {
  try {
    console.log("[PPT Agent] Started");

    await checkAgentLimit(state.userId, "ppt");

    const llm = await getModel("ppt");

    const prompt = `You are a professional presentation designer.

Return ONLY valid JSON.

Format:
{
  "title": "",
  "subtitle": "",
  "slides": [
    {
      "title": "",
      "points": ["", "", "", ""]
    }
  ]
}

Rules:
- Generate exactly 6 content slides.
- Each slide should have 4-6 concise bullet points.
- No markdown.
- No explanation.
- Return ONLY JSON.

Topic:
${state.prompt}`;

    console.log("[PPT Agent] Calling language model");

    const res = await llm.invoke(prompt);

    const content = res.content
      .replace(/```json/gi, "")
      .replace(/```/g, "")
      .trim();

    const data = JSON.parse(content);

    if (!data.title || !Array.isArray(data.slides) || !data.slides.length) {
      throw new Error("Invalid presentation data received from AI");
    }

    console.log("[PPT Agent] Generating presentation");

    const ppt = await generatePpt(data);

    const buffer = await ppt.write({
      outputType: "nodebuffer",
    });

    if (!buffer || !buffer.length) {
      throw new Error("Generated PPT file is empty");
    }

    const filename = `ppt-${Date.now()}.pptx`;

    console.log("[PPT Agent] Uploading presentation to S3");

    await uploadToS3(
      filename,
      buffer,
      "application/vnd.openxmlformats-officedocument.presentationml.presentation"
    );

    const downloadUrl = await getFromS3(filename, 24 * 60 * 60);

    await deductCredits(state.userId, "ppt");

    console.log("[PPT Agent] Presentation generated successfully");

    return {
      ...state,
      aiResponse: `# Presentation Generated

**${data.title}**

[Download PPT](${downloadUrl})

Link expires in 24 hours.`,
    };

  } catch (error) {
    console.error("[PPT Agent Error]", error);

    return {
      ...state,
      aiResponse: error?.message || "Failed to generate PPT",
    };
  }
};
