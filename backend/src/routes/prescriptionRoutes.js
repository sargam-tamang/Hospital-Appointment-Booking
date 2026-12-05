import express from "express";
import prescriptionController from "../controllers/prescriptionController.js";

const router = express.Router();


router.get("/", prescriptionController.getPrescriptions);
router.post("/", prescriptionController.createPrescription);

export default router;