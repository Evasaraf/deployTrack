import { z } from "zod";
import Deployment from "../models/Deployment.js";
import User from "../models/User.js";
import { ApiError } from "../middleware/errorHandler.js";

const createSchema = z.object({
  service: z.string().min(1),
  version: z.string().min(1),
  environment: z.enum(["dev", "staging", "prod"]),
  status: z.enum(["success", "failed", "rolled-back"]),
  notes: z.string().optional().default(""),
  deployedBy: z.string(),
});

const updateSchema = z.object({
  service: z.string().min(1).optional(),
  version: z.string().min(1).optional(),
  environment: z.enum(["dev", "staging", "prod"]).optional(),
  status: z.enum(["success", "failed", "rolled-back"]).optional(),
  notes: z.string().optional(),
  deployedBy: z.string().optional(),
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
  const deployedById = validateObjectId(data.deployedBy);
  const user = await User.findById(deployedById);
  if (!user) {
    throw new ApiError(404, "User not found");
  }

  const deployment = await Deployment.create({
    ...data,
    deployedBy: deployedById,
  });
  res.status(201).json({ success: true, data: deployment });
};

export const getDeployments = async (req, res) => {
  const { environment, status, search, page, limit } = req.query;
  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 10));

  const filter = {};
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

  const query = Deployment.find(filter);
  if (search) {
    query.or([
      { service: new RegExp(search, "i") },
      { version: new RegExp(search, "i") },
      { notes: new RegExp(search, "i") },
    ]);
  }

  const [items, total] = await Promise.all([
    query.skip((pageNum - 1) * limitNum).limit(limitNum).lean(),
    query.countDocuments(),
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
  if (data.deployedBy) {
    validateObjectId(data.deployedBy);
  }

  const deployment = await Deployment.findByIdAndUpdate(
    id,
    data,
    { new: true, runValidators: true }
  );
  if (!deployment) {
    throw new ApiError(404, "Deployment not found");
  }
  res.json({ success: true, data: deployment });
};

export const deleteDeployment = async (req, res) => {
  const id = validateObjectId(req.params.id);
  const deployment = await Deployment.findByIdAndDelete(id);
  if (!deployment) {
    throw new ApiError(404, "Deployment not found");
  }
  res.json({ success: true, data: deployment });
};
