import llm from "../config/llm.js";
import feedbackPrompt, { validateFeedback } from "../prompts/Feedback.js";

export const feedbackAgent = async (data) => {
    try{
        console.log("FEEDBACK AGENT INPUT:", data);
        const prompt = feedbackPrompt(data);

        const response = await llm.invoke(prompt);
        console.log("FEEDBACK AI RAW RESPONSE:", response.content);

        const cleaned = response.content
        .replace(/```json/g, "")
        .replace(/```/g, "")
        .trim();

        const parsed = JSON.parse(cleaned);
        console.log("FEEDBACK PARSED RESPONSE:", parsed);

        if (!validateFeedback(parsed)) {
            throw new Error("Invalid feedback response");
        }

        console.log("FEEDBACK VALIDATED RESPONSE:", parsed);
        return parsed;
    }catch (error) {
        console.error("Feedback Agent Error:", error);

        throw new Error("Failed to generate feedback");
    }
}