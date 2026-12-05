import express from "express";
import appointmentController from "../controllers/appointmentController.js";

const router = express.Router();


router.get("/", appointmentController.getAppointments);
router.post("/", appointmentController.createAppointment);
router.patch("/:id", appointmentController.cancelAppointment);

export default router;