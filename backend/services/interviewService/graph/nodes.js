import { feedbackAgent } from "../agents/feedbackAgent.js";
import { interviewAgent } from "../agents/interviewAgent.js";

export async function interviewNode(state) {
    const questions = await interviewAgent({
        role:state.role,
        type:state.type,
        useResume:state.useResume,
        resume:state.resume
    })
    return {
        questions
    }
}

export async function feedbackNode(state){
    console.log("FEEDBACK NODE INPUT:", {
        question: state.question,
        answer: state.answer,
        difficulty: state.difficulty,
        type: state.type,
        role: state.role,
    });

    const feedback = await feedbackAgent({
        question:state.question,
        answer:state.answer,
        difficulty:state.difficulty,
        type:state.type,
        role:state.role,
})
    console.log("FEEDBACK NODE OUTPUT:", feedback);
    return {
        feedback
    }
}