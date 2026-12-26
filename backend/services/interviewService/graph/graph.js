import { END, START, StateGraph } from "@langchain/langgraph";
import interviewState from "./state.js";
import { feedbackNode, interviewNode } from "./nodes.js";

function router(state){
    switch (state.action){
        case "start":
            return "interviewAgent";
        
        case "feedback":
            return "feedbackAgent";

        default:
            return END;
    }
}

const graph = new StateGraph(interviewState)
.addNode("interviewAgent", interviewNode)
.addNode("feedbackAgent", feedbackNode)

.addConditionalEdges(
    START,
    router,
    {
        interviewAgent: "interviewAgent",
        feedbackAgent: "feedbackAgent"
    }
)
.addEdge(
    "interviewAgent",
    END
)
.addEdge("feedbackAgent", END)
.compile()

export default graph