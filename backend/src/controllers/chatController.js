
// GET /chat/rag
export const getRag = async (req, res) => {
    try {
        const question = req.query.question;
        if (!question) {
            return res.status(400).json({ error: "Question is required" });
        }
        const answer = "This is a test answer";
        return res.status(200).json({ message: "RAG fetched successfully", data: answer });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

const chatController = {
    getRag,
};

export default chatController;