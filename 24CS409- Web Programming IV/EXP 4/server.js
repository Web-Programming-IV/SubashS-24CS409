require("dotenv").config();
require("express-async-errors");
const express = require("express");
const cors = require("cors");
const http = require("http");
const fs = require("fs");
const path = require("path");
const mongoose = require("mongoose");
const jwt = require("jsonwebtoken");
const { rateLimit } = require("express-rate-limit");
const { Server } = require("socket.io");
const { seedCategories } = require("./models");
const { UPLOAD_DIR } = require("./upload");

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: process.env.CLIENT_URL || "*" } });
app.set("io", io);
app.use(cors({ origin: process.env.CLIENT_URL || true }));
app.use(express.json({ limit: "2mb" }));
app.use("/uploads", express.static(UPLOAD_DIR));

const apiLimiter = rateLimit({ windowMs: 60 * 1000, max: 300, standardHeaders: true, legacyHeaders: false });
app.use("/api", apiLimiter);

// WebSockets: JWT-protected, live feed + presence + user notifications + team chat
function broadcastPresence() {
  const onlineUsers = [];
  const seen = new Set();
  for (const [, sock] of io.sockets.sockets) {
    if (sock.user && !seen.has(sock.user.id)) {
      seen.add(sock.user.id);
      onlineUsers.push({ id: sock.user.id, name: sock.user.name, role: sock.user.role, userType: sock.user.userType });
    }
  }
  io.emit("presence", onlineUsers.length);
  io.emit("presence:users", onlineUsers);
}

io.use((s, next) => {
  try { s.user = jwt.verify(s.handshake.auth.token, process.env.JWT_SECRET); next(); }
  catch { next(new Error("unauthorized")); }
});
io.on("connection", (s) => {
  s.join(`user:${s.user.id}`);
  broadcastPresence();
  s.on("chat", (t) => {
    const text = String(t).trim().slice(0, 300);
    if (text) io.emit("chat", { name: s.user.name, userType: s.user.userType, text, at: Date.now() });
  });
  s.on("disconnect", () => broadcastPresence());
});

app.get("/api/health", (req, res) => res.json({ ok: true }));
app.use("/api/auth", require("./auth").router);
app.use("/api/questions", require("./questions"));
app.use("/api/resources", require("./resources"));
app.use("/api/community", require("./community"));
app.use("/api/entries", require("./entries"));

const dist = path.join(__dirname, "client", "dist");
if (fs.existsSync(dist)) {
  app.use(express.static(dist));
  app.get("*", (req, res) => res.sendFile(path.join(dist, "index.html")));
}

app.use((err, req, res, next) => {
  if (err.code === 11000) return res.status(409).json({ message: "Already exists" });
  if (err.message && err.message.includes("Unsupported file type")) return res.status(400).json({ message: err.message });
  if (err.code === "LIMIT_FILE_SIZE") return res.status(400).json({ message: "File exceeds 5MB limit" });
  const bad = ["ValidationError", "CastError"].includes(err.name);
  if (!bad) console.error(err);
  res.status(bad ? 400 : 500).json({ message: bad ? err.message : "Server error" });
});

mongoose.connect(process.env.MONGO_URI)
  .then(async () => {
    await seedCategories();
    server.listen(process.env.PORT || 5000, () => console.log("EchoVault running on port " + (process.env.PORT || 5000)));
  })
  .catch((e) => { console.error("MongoDB connection failed:", e.message); process.exit(1); });
