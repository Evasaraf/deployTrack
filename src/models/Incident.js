import mongoose from "mongoose";

const incidentSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, required: true, trim: true },
    severity: {
      type: String,
      required: true,
      enum: ["P1", "P2", "P3", "P4"],
    },
    status: {
      type: String,
      required: true,
      enum: ["open", "investigating", "resolved"],
      default: "open",
    },
    service: { type: String, required: true, trim: true },
    assignee: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    relatedDeployment: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Deployment",
      default: null,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    updates: [
      {
        message: { type: String, required: true, trim: true },
        author: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "User",
          required: true,
        },
        at: { type: Date, default: Date.now },
      },
    ],
    resolvedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

// Safety net for direct model saves (findByIdAndUpdate bypasses this,
// so the controller also sets resolvedAt explicitly).
incidentSchema.pre("save", function () {
  if (this.status === "resolved") {
    if (!this.resolvedAt) this.resolvedAt = new Date();
  } else {
    this.resolvedAt = null;
  }
});

incidentSchema.index({ severity: 1 });
incidentSchema.index({ status: 1 });
incidentSchema.index({ service: 1 });
incidentSchema.index({ createdAt: -1 });

export default mongoose.model("Incident", incidentSchema);
