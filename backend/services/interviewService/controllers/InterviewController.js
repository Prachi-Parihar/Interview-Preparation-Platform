
import mongoose from "mongoose";
import redis from "../../../shared/redis/redis.js";
import graph from "../graph/graph.js";
import Interview from "../models/interviewModel.js";
import { summaryAgent } from "../agents/summaryAgent.js";
import { computeOverallScore } from "../prompts/SummaryPrompt.js";

export const startInterview = async (req, res) => {
    try {
        const userId = req.headers["x-user-id"];

        const {
            type,
            role,
            useResume = false,
            resume = {},
        } = req.body;

        if (!type || !role) {
            return res.status(400).json({
                success: false,
                message: "Interview type and role are required",
            });
        }

        const result = await graph.invoke({
            action: "start",
            role,
            type,
            useResume,
            resume,
        });

        const questions = result.questions;

        if (!questions || questions.length === 0) {
            return res.status(500).json({
                success: false,
                message: "Failed to generate interview questions",
            });
        }

        const newInterview = await Interview.create({
            userId,
            type,
            role,
            useResume,
            questions,
            currentQuestion: 0,
            status: "in-progress",
        });

        await redis.del(`interviews:${userId}`);

        return res.status(200).json({
            success: true,
            interviewId: newInterview._id,
            currentQuestion: 0,
            totalQuestions: newInterview.questions.length,
            question: newInterview.questions[0],
        });
    } catch (error) {
        console.log(error);

        return res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};


export const submitAnswer = async (req, res) => {
    try {
        const userId = req.headers["x-user-id"];
        const { interviewId, answer } = req.body;
        console.log("SUBMIT ANSWER REQUEST:", {
            interviewId,
            answer,
        });

        if (!interviewId || !answer) {
            return res.status(400).json({
                success: false,
                message: "Interview Id and Answer are required",
            });
        }

        const currentInterview = await Interview.findOne({
            _id: interviewId,
            userId,
        });

        if (!currentInterview) {
            return res.status(404).json({
                success: false,
                message: "Interview not found",
            });
        }

        if (currentInterview.status === "completed") {
            return res.status(400).json({
                success: false,
                message: "Interview already completed",
            });
        }

        const index = currentInterview.currentQuestion;
        const currentQuestion = currentInterview.questions[index];
        console.log("CURRENT QUESTION:", {
            index,
            question: currentQuestion?.question,
            answer,
        });

        if (!answer || !answer.trim()) {
    return res.status(400).json({
        success: false,
        message: "Please answer the current question before continuing",
    });
}

        if (!currentQuestion) {
            return res.status(400).json({
                success: false,
                message: "Invalid question index",
            });
        }

        currentQuestion.userAnswer = answer;
        console.log("ANSWER SAVED ON QUESTION:", {
            index,
            userAnswer: currentQuestion.userAnswer,
        });

        const completed =
    index === currentInterview.questions.length - 1;

        const result = await graph.invoke({
            action: "feedback",
            question: currentQuestion.question,
            answer,
            difficulty: currentQuestion.difficulty,
            completed,
            role: currentInterview.role,
            type: currentInterview.type,
            questions: currentInterview.questions,
        });
        console.log("GRAPH FEEDBACK RESULT:", result);

        currentQuestion.feedback = result.feedback;
        currentInterview.currentQuestion++;

        await currentInterview.save();

        const savedInterview = await Interview.findOne({
            _id: interviewId,
            userId,
        });

        if (!savedInterview) {
            throw new Error("Saved interview not found");
        }

        console.log("FEEDBACK SAVED:", {
            interviewId,
            questionIndex: index,
            feedbackScore:
                savedInterview.questions[index]?.feedback?.score,
            feedbackSaved:
                savedInterview.questions[index]?.feedback?.score !==
                undefined,
        });

        if (completed) {
            const overallScore = computeOverallScore(
                savedInterview.questions
            );

            console.log("LATEST INTERVIEW AFTER FEEDBACK SAVE:", {
                interviewId,
                status: savedInterview.status,
                questionScores: savedInterview.questions.map(
                    (question) => question.feedback?.score
                ),
                overallScore,
            });

            savedInterview.overallScore = overallScore;
            savedInterview.status = "completed";
            await savedInterview.save();

            console.log("OVERALL SCORE AND STATUS SAVED:", {
                interviewId,
                overallScore: savedInterview.overallScore,
                status: savedInterview.status,
            });

            await redis.del(`interviews:${userId}`);

            const report = await summaryAgent({
                role: savedInterview.role,
                type: savedInterview.type,
                questions: savedInterview.questions,
                overallScore,
            });

            savedInterview.summary = report.summary;
            savedInterview.strengths = report.strengths;
            savedInterview.weaknesses = report.weaknesses;
            savedInterview.recommendations = report.recommendations;
            await savedInterview.save();

            return res.status(200).json({
                success: true,
                completed: true,
                interview: savedInterview,
            });
        }

        console.log("INTERVIEW SAVED:", {
            index,
            userAnswer: currentInterview.questions[index].userAnswer,
            feedback: currentInterview.questions[index].feedback,
            currentQuestion: currentInterview.currentQuestion,
        });

        await redis.del(`interviews:${userId}`);

        return res.status(200).json({
            success: true,
            completed: false,
            currentQuestion: currentInterview.currentQuestion,
            question:
                currentInterview.questions[
                    currentInterview.currentQuestion
                ],
            feedback: result.feedback,
        });
    } catch (error) {
        console.log(error);

        return res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};


export const getInterview = async (req, res) => {
    try {
        const userId = req.headers["x-user-id"];
        const { id } = req.params;

        const currentInterview = await Interview.findOne({
            _id: id,
            userId,
        });

        if (!currentInterview) {
            return res.status(404).json({
                success: false,
                message: "Interview not found",
            });
        }

        return res.status(200).json({
            success: true,
            interview: currentInterview,
        });
    } catch (error) {
        console.log(error);

        return res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};


export const getAllInterviews = async (req, res) => {
    try {
        const userId = req.headers["x-user-id"];

        const cache = await redis.get(`interviews:${userId}`);

        if (cache) {
            const cachedPayload = JSON.parse(cache);
            console.log("DASHBOARD CACHE:", {
                userId,
                averageScore: cachedPayload?.stats?.averageScore,
            });

            return res.status(200).json(cachedPayload);
        }

        if (!mongoose.isValidObjectId(userId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid user id",
            });
        }

        const objectUserId = new mongoose.Types.ObjectId(userId);
        console.log("DASHBOARD USER IDs:", {
            headerUserId: userId,
            objectUserId: objectUserId.toString(),
        });

        const [interviews, averageData] = await Promise.all([
            Interview.find({ userId: objectUserId }).sort({
                createdAt: -1,
            }),
            Interview.aggregate([
                {
                    $match: {
                        userId: objectUserId,
                        status: "completed",
                    },
                },
                {
                    $group: {
                        _id: null,
                        totalScore: {
                            $sum: {
                                $ifNull: ["$overallScore", 0],
                            },
                        },
                        completedCount: {
                            $sum: 1,
                        },
                    },
                },
            ]),
        ]);

        const completed = interviews.filter(
            (item) => item.status === "completed"
        );

     const totalQuestions = interviews.reduce(
  (sum, item) =>
    sum +
    (item.questions || []).filter(
      (question) =>
        typeof question.userAnswer === "string" &&
        question.userAnswer.trim().length > 0
    ).length,
  0
);

        const averageScore =
            averageData.length > 0
                ? Math.round(
                      averageData[0].totalScore /
                          averageData[0].completedCount
                  )
                : 0;

        console.log("DASHBOARD AGGREGATE:", {
            userId,
            objectUserId: objectUserId.toString(),
            completedCount: averageData[0]?.completedCount ?? 0,
            totalScore: averageData[0]?.totalScore ?? 0,
            averageScore,
            completedOverallScores: completed.map(
                (item) => item.overallScore
            ),
            scoreScaleWarning:
                completed.some(
                    (item) =>
                        Number(item.overallScore) > 0 &&
                        Number(item.overallScore) <= 10
                )
                    ? "Some completed scores are 0-10 scale"
                    : "No 0-10 score detected",
        });

        const stats = {
            totalInterviews: interviews.length,
            totalQuestions,
            completed: completed.length,
            averageScore,
        };

        const getAverageData = (list) => {
            const skills = [
                { key: "correctness", name: "Correctness" },
                { key: "clarity", name: "Clarity" },
                { key: "relevance", name: "Relevance" },
                { key: "detail", name: "Detail" },
                { key: "efficiency", name: "Efficiency" },
                { key: "communication", name: "Communication" },
                { key: "problemSolving", name: "Problem Solving" },
                { key: "creativity", name: "Creativity" },
            ];

            const total = {};
            skills.forEach((skill) => {
                total[skill.key] = 0;
            });

            let count = 0;

            list.forEach((item) => {
                item.questions.forEach((question) => {
                    if (!question.feedback) {
                        return;
                    }

                    skills.forEach((skill) => {
                        total[skill.key] +=
                            question.feedback[skill.key] || 0;
                    });

                    count++;
                });
            });

            return skills.map((skill) => ({
                skills: skill.name,
                score:
                    count > 0
                        ? Math.round(total[skill.key] / count)
                        : 0,
            }));
        };

        const technicalInterviews = completed.filter(
            (item) => item.type === "Technical"
        );

        const hrInterviews = completed.filter(
            (item) => item.type === "Hr"
        );

        const technicalData = getAverageData(technicalInterviews);
        const hrData = getAverageData(hrInterviews);

        const technicalCount = technicalInterviews.length;
        const hrCount = hrInterviews.length;

        const payload = {
            success: true,
            interviews,
            stats,
            technicalData,
            hrData,
            technicalCount,
            hrCount,
        };

        console.log("DASHBOARD API RESPONSE:", {
            userId,
            completed: stats.completed,
            averageScore: payload.stats.averageScore,
        });

        await redis.set(
            `interviews:${userId}`,
            JSON.stringify(payload),
            "EX",
            600
        );

        return res.status(200).json(payload);
    } catch (error) {
        console.log(error);

        return res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};
