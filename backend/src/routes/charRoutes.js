import express from "express";
import chatController from "../controllers/chatController.js";

const router = express.Router();


router.get("/", chatController.getRag);
router.post("/", chatController.getRag);

export default router;