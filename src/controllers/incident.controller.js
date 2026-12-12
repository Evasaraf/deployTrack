import { z } from "zod";
import Incident from "../models/Incident.js";
import { ApiError } from "../middleware/errorHandler.js";

const objectId = (field) =>
  z.string().regex(/^[a-f\d]{24}$/i, `Invalid ${field} ID`);

const createSchema = z.object({
  title: z.string().trim().min(1),
  description: z.string().trim().min(1),
  severity: z.enum(["P1", "P2", "P3", "P4"]),
  status: z.enum(["open", "investigating", "resolved"]).default("open"),
  service: z.string().trim().min(1),
  assignee: objectId("assignee").nullable().optional(),
  relatedDeployment: objectId("relatedDeployment").nullable().optional(),
  // No createdBy / updates / resolvedAt: never accepted from the body.
});

const updateSchema = z.object({
  title: z.string().trim().min(1).optional(),
  description: z.string().trim().min(1).optional(),
  severity: z.enum(["P1", "P2", "P3", "P4"]).optional(),
  status: z.enum(["open", "investigating", "resolved"]).optional(),
  service: z.string().trim().min(1).optional(),
  assignee: objectId("assignee").nullable().optional(),
  relatedDeployment: objectId("relatedDeployment").nullable().optional(),
}).refine((data) => Object.keys(data).length > 0, {
  message: "At least one field must be provided",
});

const addUpdateSchema = z.object({
  message: z.string().trim().min(1),
});

const validateObjectId = (value) => {
  if (!/^[a-f\d]{24}$/i.test(value)) {
    throw new ApiError(400, "Invalid ID");
  }
  return value;
};

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const canModify = (req, incident) =>
  req.user.role === "admin" ||
  incident.createdBy.toString() === req.user._id.toString();

export const createIncident = async (req, res) => {
  const data = createSchema.parse(req.body);

  const incident = await Incident.create({
    ...data,
    createdBy: req.user._id,
    resolvedAt: data.status === "resolved" ? new Date() : null,
  });
  res.status(201).json({ success: true, data: incident });
};

export const getIncidents = async (req, res) => {
  const { severity, status, service, page, limit } = req.query;
  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  // Pagination capped at 50 (tighter than deployments' 100).
  const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 10));

  const filter = {};
  if (severity) {
    if (!["P1", "P2", "P3", "P4"].includes(severity)) {
      throw new ApiError(400, "Invalid severity filter");
    }
    filter.severity = severity;
  }
  if (status) {
    if (!["open", "investigating", "resolved"].includes(status)) {
      throw new ApiError(400, "Invalid status filter");
    }
    filter.status = status;
  }
  if (service) {
    // Exact match, but built from an escaped regex so no user input
    // can inject pattern syntax.
    filter.service = new RegExp(`^${escapeRegex(service)}$`, "i");
  }

  const [items, total] = await Promise.all([
    Incident.find(filter)
      .sort({ createdAt: -1 })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum)
      .populate("createdBy", "name email")
      .populate("relatedDeployment", "service version environment status")
      .lean(),
    Incident.countDocuments(filter),
  ]);

  res.json({
    success: true,
    data: items,
    pagination: {
      page: pageNum,
      limit: limitNum,
      total,
      totalPages: Math.ceil(total / limitNum),
    },
  });
};

export const getIncidentById = async (req, res) => {
  const id = validateObjectId(req.params.id);
  const incident = await Incident.findById(id)
    .populate("createdBy", "name email")
    .populate("relatedDeployment", "service version environment status");
  if (!incident) {
    throw new ApiError(404, "Incident not found");
  }
  res.json({ success: true, data: incident });
};

export const updateIncident = async (req, res) => {
  const id = validateObjectId(req.params.id);
  const data = updateSchema.parse(req.body);

  // Fetch + authorize BEFORE mutating (unlike the deployment update).
  const existing = await Incident.findById(id);
  if (!existing) {
    throw new ApiError(404, "Incident not found");
  }
  if (!canModify(req, existing)) {
    throw new ApiError(403, "Not authorized to update this incident");
  }

  if (data.status === "resolved") {
    data.resolvedAt = new Date();
  } else if (data.status) {
    data.resolvedAt = null; // Re-opened / back to investigating.
  }

  const incident = await Incident.findByIdAndUpdate(id, data, {
    new: true,
    runValidators: true,
  })
    .populate("createdBy", "name email")
    .populate("relatedDeployment", "service version environment status");
  res.json({ success: true, data: incident });
};

export const deleteIncident = async (req, res) => {
  const id = validateObjectId(req.params.id);
  const incident = await Incident.findById(id);
  if (!incident) {
    throw new ApiError(404, "Incident not found");
  }
  if (!canModify(req, incident)) {
    throw new ApiError(403, "Not authorized to delete this incident");
  }
  await Incident.findByIdAndDelete(id);
  res.json({ success: true, data: incident });
};

export const addIncidentUpdate = async (req, res) => {
  const id = validateObjectId(req.params.id);
  const { message } = addUpdateSchema.parse(req.body);

  const incident = await Incident.findById(id);
  if (!incident) {
    throw new ApiError(404, "Incident not found");
  }

  incident.updates.push({
    message,
    author: req.user._id,
    at: new Date(),
  });
  await incident.save();
  await incident.populate([
    { path: "createdBy", select: "name email" },
    { path: "relatedDeployment", select: "service version environment status" },
  ]);
  res.status(201).json({ success: true, data: incident });
};
