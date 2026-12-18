
import fs from "fs";
import { PDFParse } from "pdf-parse";
import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";
import { vectorStore } from "../config/vectorDb.js";
import { getModel } from "../config/llmModels.js";
import {
  HumanMessage,
  SystemMessage,
} from "@langchain/core/messages";
import { deductCredits } from "../utils/deductCredits.js";
import { checkAgentLimit } from "../config/agentlimit.js";

export const pdfRag = async (state) => {
  const filePath = state.file?.path;

  try {
    console.log("[PDF RAG] Started");

    await checkAgentLimit(state.userId, "pdf");

    if (!filePath || !fs.existsSync(filePath)) {
      throw new Error("Uploaded PDF file was not found on the server.");
    }

    const buffer = fs.readFileSync(filePath);

    const pdf = new PDFParse({
      data: buffer,
    });

    console.log("[PDF RAG] Extracting PDF text");

    const result = await pdf.getText();
    const text = result?.text?.trim();

    if (!text) {
      throw new Error(
        "No readable text found in this PDF. It may be scanned or image-based."
      );
    }

    const splitter = new RecursiveCharacterTextSplitter({
      chunkSize: 1000,
      chunkOverlap: 200,
    });

    const docs = await splitter.createDocuments([text]);

    if (!docs.length) {
      throw new Error("Could not split PDF text into documents.");
    }

    const collectionName = `pdf-${Date.now()}`;

    console.log("[PDF RAG] Creating vector store");

    const store = await vectorStore(docs, collectionName);

    const question = state.prompt?.trim() || "Summarize this PDF.";

    const relevantDocs = await store.similaritySearch(question, 5);

    if (!relevantDocs.length) {
      throw new Error("Could not find relevant content in the PDF.");
    }

    const context = relevantDocs
      .map((doc) => doc.pageContent)
      .join("\n\n");

    const llm = await getModel("pdf-rag");

    const messages = [
      new SystemMessage(`
You are CortexAI PDF Assistant.

Rules:
- Answer only using the uploaded PDF.
- Never invent information.
- If the answer is not present in the PDF, say:
"I couldn't find this information in the uploaded PDF."
- Use Markdown formatting.
`),
      new HumanMessage(`
PDF Context:
${context}

Question:
${question}
`),
    ];

    console.log("[PDF RAG] Calling language model");

    const response = await llm.invoke(messages);

    await deductCredits(state.userId, "pdf");

    console.log("[PDF RAG] Analysis completed");

    return {
      ...state,
      aiResponse: response.content,
    };
  } catch (error) {
    console.error("[PDF RAG Error]", error);

    return {
      ...state,
      aiResponse: error?.message || "Failed to analyze PDF.",
    };
  } finally {
    if (filePath && fs.existsSync(filePath)) {
      try {
        fs.unlinkSync(filePath);
        console.log("[PDF RAG] Temporary file deleted");
      } catch (cleanupError) {
        console.error(
          "[PDF RAG Cleanup Error]",
          cleanupError
        );
      }
    }
  }
};
