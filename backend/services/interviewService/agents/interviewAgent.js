import llm from "../config/llm.js";
import hrInterviewPrompt from "../prompts/HrInterview.js"
import techInterviewPrompt from "../prompts/TechInterview.js"

export const interviewAgent = async (data) => {
    try{
        const prompt = data.type?.toLowerCase() === "hr" ? hrInterviewPrompt(data) : techInterviewPrompt(data);

        const response = await llm.invoke(prompt);

        const cleaned = response.content
        .replace(/```json/g, "")
        .replace(/```/g, "")
        .trim();

        const questions = JSON.parse(cleaned);

        if (!Array.isArray(questions) || questions.length !== 6) {
            throw new Error("Interview questions must contain exactly 6 items.");
        }

        return questions.map((item) => {
            const question =
                typeof item?.question === "string" ? item.question.trim() : "";
            const wordCount = question ? question.split(/\s+/).length : 0;

            if (!question || wordCount > 25) {
                throw new Error("Each interview question must be 25 words or fewer.");
            }

            return {
                ...item,
                question,
                difficulty: "medium",
            };
        });
    }catch (error) {
        console.log("Interview Agent Parse Error");
        console.log(error);

        throw new Error("Failed to generate interview questions.");
    }
}