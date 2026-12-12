import mongoose from "mongoose";

const deploymentSchema = new mongoose.Schema(
  {
    service: { type: String, required: true, trim: true },
    version: { type: String, required: true, trim: true },
    environment: {
      type: String,
      required: true,
      enum: ["dev", "staging", "prod"],
    },
    status: {
      type: String,
      required: true,
      enum: ["success", "failed", "rolled-back"],
    },
    notes: { type: String, default: "", trim: true },
    deployedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  { timestamps: true }
);

deploymentSchema.index({ environment: 1 });
deploymentSchema.index({ status: 1 });
deploymentSchema.index({ service: 1 });
deploymentSchema.index({ createdAt: -1 });

export default mongoose.model("Deployment", deploymentSchema);
