import dns from "node:dns";
dns.setServers(["8.8.8.8", "1.1.1.1"]);

import "dotenv/config";
import app from "./app.js";
import { connectDB } from "./config/db.js";

const start = async () => {
  await connectDB(process.env.MONGO_URI);
  const PORT = process.env.PORT || 5000;
  app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
};
start();