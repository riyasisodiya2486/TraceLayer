import express from "express";
import http from "http";
import { Server as SocketIOServer } from "socket.io";
import cors from "cors";
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";
import assessmentsRouter from "./src/routes/assessments.js";
import uploadRouter from "./src/routes/upload.js";
import mapRouter from "./src/routes/map.js";
import analyticsRouter from "./src/routes/analytics.js";
import reportsRouter from "./src/routes/reports.js";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const server = http.createServer(app);
const io = new SocketIOServer(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST", "PATCH"]
  }
});

app.set("io", io);

app.use(cors());
app.use(express.json());

// Static uploads folder
const uploadsPath = path.join(__dirname, "uploads");
app.use("/uploads", express.static(uploadsPath));

// Routes
app.use("/assessments", assessmentsRouter);
app.use("/upload", uploadRouter);
app.use("/map", mapRouter);
app.use("/analytics", analyticsRouter);
app.use("/reports", reportsRouter);

io.on("connection", (socket) => {
  console.log("Client connected:", socket.id);
  socket.on("disconnect", () => {
    console.log("Client disconnected:", socket.id);
  });
});

const PORT = process.env.PORT || 4000;

server.listen(PORT, () => {
  console.log(`Server listening on port ${PORT}`);
});

