import { z } from "zod";
import Deployment from "../models/Deployment.js";
import { ApiError } from "../middleware/errorHandler.js";

const createSchema = z.object({
  service: z.string().min(1),
  version: z.string().min(1),
  environment: z.enum(["dev", "staging", "prod"]),
  status: z.enum(["success", "failed", "rolled-back"]),
  notes: z.string().optional().default(""),
});

const updateSchema = z.object({
  service: z.string().min(1).optional(),
  version: z.string().min(1).optional(),
  environment: z.enum(["dev", "staging", "prod"]).optional(),
  status: z.enum(["success", "failed", "rolled-back"]).optional(),
  notes: z.string().optional(),
}).refine((data) => Object.keys(data).length > 0, {
  message: "At least one field must be provided",
});

const validateObjectId = (value) => {
  if (!/^[a-f\d]{24}$/i.test(value)) {
    throw new ApiError(400, "Invalid ID");
  }
  return value;
};

export const createDeployment = async (req, res) => {
  const data = createSchema.parse(req.body);

  const deployment = await Deployment.create({
    ...data,
    deployedBy: req.user._id,
  });
  res.status(201).json({ success: true, data: deployment });
};

export const getDeployments = async (req, res) => {
  const { environment, status, search, page, limit } = req.query;
  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 10));

  // Build one filter object including search $or
  let filter = {};
  if (environment) {
    if (!["dev", "staging", "prod"].includes(environment)) {
      throw new ApiError(400, "Invalid environment filter");
    }
    filter.environment = environment;
  }
  if (status) {
    if (!["success", "failed", "rolled-back"].includes(status)) {
      throw new ApiError(400, "Invalid status filter");
    }
    filter.status = status;
  }

  const escapedSearch = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

  const query = Deployment.find(filter);
  if (search) {
    query.$or = [
      { service: new RegExp(escapedSearch, "i") },
      { version: new RegExp(escapedSearch, "i") },
      { notes: new RegExp(escapedSearch, "i") },
    ];
  }

  const [items, total] = await Promise.all([
    Deployment.find(filter)
      .sort({ createdAt: -1 })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum)
      .populate("deployedBy", "name email")
      .lean(),
    Deployment.countDocuments(filter),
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

export const getDeploymentById = async (req, res) => {
  const id = validateObjectId(req.params.id);
  const deployment = await Deployment.findById(id);
  if (!deployment) {
    throw new ApiError(404, "Deployment not found");
  }
  res.json({ success: true, data: deployment });
};

export const updateDeployment = async (req, res) => {
  const id = validateObjectId(req.params.id);
  const data = updateSchema.parse(req.body);

  const deployment = await Deployment.findByIdAndUpdate(
    id,
    data,
    { new: true, runValidators: true }
  );
  if (!deployment) {
    throw new ApiError(404, "Deployment not found");
  }
  if (req.user.role !== "admin" && deployment.deployedBy.toString() !== req.user._id.toString()) {
    throw new ApiError(403, "Not authorized to update this deployment");
  }
  res.json({ success: true, data: deployment });
};

export const deleteDeployment = async (req, res) => {
  const id = validateObjectId(req.params.id);
  const deployment = await Deployment.findById(id);
  if (!deployment) {
    throw new ApiError(404, "Deployment not found");
  }
  if (req.user.role !== "admin" && deployment.deployedBy.toString() !== req.user._id.toString()) {
    throw new ApiError(403, "Not authorized to delete this deployment");
  }
  await Deployment.findByIdAndDelete(id);
  res.json({ success: true, data: deployment });
};
