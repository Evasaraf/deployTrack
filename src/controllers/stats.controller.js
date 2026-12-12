import Incident from "../models/Incident.js";
import Deployment from "../models/Deployment.js";

export const getOverview = async (req, res) => {
  const [openIncidentsBySeverity, successAgg, incidentsByService] =
    await Promise.all([
      Incident.aggregate([
        { $match: { status: "open" } },
        { $group: { _id: "$severity", count: { $sum: 1 } } },
        { $sort: { _id: 1 } },
        { $project: { _id: 0, severity: "$_id", count: 1 } },
      ]),
      Deployment.aggregate([
        {
          $group: {
            _id: null,
            total: { $sum: 1 },
            successCount: {
              $sum: { $cond: [{ $eq: ["$status", "success"] }, 1, 0] },
            },
          },
        },
      ]),
      Incident.aggregate([
        { $group: { _id: "$service", count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $project: { _id: 0, service: "$_id", count: 1 } },
      ]),
    ]);

  const { total = 0, successCount = 0 } = successAgg[0] ?? {};

  res.json({
    success: true,
    data: {
      openIncidentsBySeverity,
      deploymentSuccessRate: total ? successCount / total : 0,
      incidentsByService,
    },
  });
};
