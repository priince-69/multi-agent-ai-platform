
import { checkAgentLimit } from "../config/agentlimit.js";
import { getModel } from "../config/llmModels.js";
import { deductCredits } from "../utils/deductCredits.js";
import generatePdf from "../utils/generatePdf.js";
import { getFromS3 } from "../utils/getFromS3.js";
import { uploadToS3 } from "../utils/uploadToS3.js";

export const pdfAgent = async (state) => {
  try {
    console.log("[PDF Agent] Started");

    await checkAgentLimit(state.userId, "pdf");

    const llm = await getModel("pdf");

    const prompt = `
You are an expert document writer.

Return ONLY valid JSON. Do not use Markdown code fences.

Use exactly this structure:
{
  "title": "",
  "subtitle": "",
  "sections": [
    {
      "heading": "",
      "points": []
    }
  ]
}

Generate 4-8 sections.
Each section should have 3-6 concise bullet points.

Topic:
${state.prompt}
`;

    console.log("[PDF Agent] Calling language model");

    const res = await llm.invoke(prompt);

    let content = res.content;

    if (Array.isArray(content)) {
      content = content
        .map((item) => item.text || "")
        .join("\n");
    }

    if (typeof content !== "string" || !content.trim()) {
      throw new Error("Language model returned an empty response.");
    }

    // Remove optional Markdown JSON fences.
    content = content
      .replace(/^```(?:json)?\s*/i, "")
      .replace(/\s*```$/i, "")
      .trim();

    const data = JSON.parse(content);

    if (
      !data.title ||
      !Array.isArray(data.sections) ||
      data.sections.length === 0
    ) {
      throw new Error("Invalid PDF content returned by the language model.");
    }

    console.log("[PDF Agent] Generating PDF");

    const pdfBuffer = await generatePdf(data);

    if (!pdfBuffer || !pdfBuffer.length) {
      throw new Error("PDF generator returned an empty file.");
    }

    const filename = `pdf-${Date.now()}.pdf`;

    console.log("[PDF Agent] Uploading PDF to S3");

    await uploadToS3(
      filename,
      pdfBuffer,
      "application/pdf"
    );

    const downloadUrl = await getFromS3(filename, 24 * 60);

    if (!downloadUrl) {
      throw new Error("Could not generate PDF download URL.");
    }

    await deductCredits(state.userId, "pdf");

    console.log("[PDF Agent] PDF generated successfully");

    return {
      ...state,
      aiResponse: `# PDF Generated

**${data.title}**

[Download PDF](${downloadUrl})

_Link expires in 10 minutes._`,
    };
  } catch (error) {
    console.error("[PDF Agent Error]", error);

    return {
      ...state,
      aiResponse:
        error?.message || "Failed to generate PDF.",
    };
  }
};
