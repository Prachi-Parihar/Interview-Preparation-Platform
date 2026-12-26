import llm from "../config/llm.js";
import summaryPrompt, { validateSummary } from "../prompts/SummaryPrompt.js";

export const summaryAgent = async (data) => {
    try{
        const prompt = summaryPrompt(data);

        const response = await llm.invoke(prompt);

        const cleaned = response.content
        .replace(/```json/g, "")
        .replace(/```/g, "")
        .trim();

        const parsed = JSON.parse(cleaned);

        if (!validateSummary(parsed, data.questions)) {
            throw new Error("Invalid summary response");
        }

        return parsed;
    }catch (error) {
        console.error("Summary Agent Error:", error);

        throw new Error("Failed to generate summary");
    }
}