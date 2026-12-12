import { Router } from "express";
import {
  createIncident,
  getIncidents,
  getIncidentById,
  updateIncident,
  deleteIncident,
  addIncidentUpdate,
} from "../controllers/incident.controller.js";
import { protect } from "../middleware/auth.js";

const router = Router();

router.post("/", protect, createIncident);
router.get("/", protect, getIncidents);
router.get("/:id", protect, getIncidentById);
router.put("/:id", protect, updateIncident);
router.delete("/:id", protect, deleteIncident);
router.post("/:id/updates", protect, addIncidentUpdate);

export default router;
