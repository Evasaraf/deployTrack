import { Router } from "express";
import {
  createDeployment,
  getDeployments,
  getDeploymentById,
  updateDeployment,
  deleteDeployment,
} from "../controllers/deployment.controller.js";
import { validate } from "../middleware/validate.js";
import { protect } from "../middleware/auth.js";

const router = Router();

// createSchema is validated in the controller, so we just need protect middleware
router.post("/", protect, createDeployment);
router.get("/", protect, getDeployments);
router.get("/:id", protect, getDeploymentById);
router.put("/:id", protect, updateDeployment);
router.delete("/:id", protect, deleteDeployment);

export default router;
