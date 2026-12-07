import { answerQuestion } from "../../../RAG/query.js";

export const getRag = async (req, res) => {
    try {
        const question = String(req.query.question || req.body?.question || "").trim();
        if (!question) {
            return res.status(400).json({ error: "Question is required" });
        }
        const answer = await answerQuestion(question);
        return res.status(200).json({ message: "RAG fetched successfully", data: answer });
    } catch (error) {
        return res.status(500).json({ error: error.message });
    }
};

const chatController = {
    getRag,
};

export default chatController;