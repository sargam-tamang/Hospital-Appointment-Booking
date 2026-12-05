import express from "express";
import userController from "../controllers/userController.js";

const router = express.Router();

//login and logout
router.post("/login", userController.login);
router.post("/logout", userController.logout);

router.get("/homepage", userController.homepage);


router.get("/", userController.getAllUsers);
router.get("/:id", userController.getUserById);


export default router;