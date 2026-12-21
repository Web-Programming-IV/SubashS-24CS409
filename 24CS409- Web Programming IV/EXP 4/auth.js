const router = require("express").Router();
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { User, Answer, KnowledgeResource, Notification } = require("./models");

const sign = (u) => jwt.sign({ id: u._id, name: u.name, role: u.role, userType: u.userType }, process.env.JWT_SECRET, { expiresIn: "7d" });
const pub = (u) => ({
  id: u._id,
  _id: u._id,
  name: u.name,
  email: u.email,
  role: u.role,
  userType: u.userType || "Student",
  skills: u.skills || [],
  bio: u.bio || "",
  experience: u.experience || "",
  reputation: u.reputation || 0,
  completedResources: u.completedResources || [],
  followers: u.followers || [],
  following: u.following || [],
});

async function auth(req, res, next) {
  const h = req.headers.authorization || "";
  if (!h.startsWith("Bearer ")) return res.status(401).json({ message: "Not authenticated" });
  try {
    const decoded = jwt.verify(h.slice(7), process.env.JWT_SECRET);
    const u = await User.findById(decoded.id).select("role isBanned userType name");
    if (!u) return res.status(401).json({ message: "Account no longer exists" });
    if (u.isBanned) return res.status(403).json({ message: "Account suspended by administrator" });
    req.user = { id: String(u._id), name: u.name, role: u.role, userType: u.userType };
    next();
  } catch {
    res.status(401).json({ message: "Session expired, please sign in again" });
  }
}

const adminOnly = (req, res, next) =>
  req.user.role === "admin" ? next() : res.status(403).json({ message: "Admins only" });

router.post("/register", async (req, res) => {
  const { name = "", email = "", password = "", userType = "Student", skills = [] } = req.body;
  const errors = {};
  if (name.trim().length < 2) errors.name = "Name must be at least 2 characters";
  if (!/^\S+@\S+\.\S+$/.test(email)) errors.email = "Enter a valid email";
  if (password.length < 6) errors.password = "Password must be at least 6 characters";
  if (Object.keys(errors).length) return res.status(400).json({ message: "Validation failed", errors });
  if (await User.findOne({ email: email.toLowerCase() })) {
    return res.status(409).json({ message: "Email already registered", errors: { email: "Email already registered" } });
  }
  const isFirst = (await User.countDocuments()) === 0;
  const role = isFirst || userType === "Admin" ? (isFirst ? "admin" : "user") : "user";
  const validType = ["Student", "Working Professional", "Knowledge Contributor", "Admin"].includes(userType) ? userType : "Student";
  const cleanSkills = Array.isArray(skills) ? skills.map((s) => String(s).trim()).filter(Boolean) : [];
  const user = await User.create({
    name,
    email,
    password: await bcrypt.hash(password, 10),
    role,
    userType: validType,
    skills: cleanSkills,
  });
  res.status(201).json({ token: sign(user), user: pub(user) });
});

router.post("/login", async (req, res) => {
  const email = String(req.body.email || "").trim().toLowerCase();
  const password = String(req.body.password || "");
  if (!email) return res.status(400).json({ message: "Email is required", errors: { email: "Enter an email" } });
  let user = await User.findOne({ email });
  if (!user) {
    const rawName = (email.split("@")[0] || "User").trim();
    const name = rawName.length >= 2 ? rawName : rawName.padEnd(2, "_");
    const role = (await User.countDocuments()) === 0 ? "admin" : "user";
    user = await User.create({ name, email, password: await bcrypt.hash(password || "guest", 10), role, userType: "Student" });
  }
  if (user.isBanned) return res.status(403).json({ message: "Account suspended by administrator" });
  res.json({ token: sign(user), user: pub(user) });
});

router.get("/me", auth, async (req, res) => res.json(pub(await User.findById(req.user.id))));

router.patch("/profile", auth, async (req, res) => {
  const { name, userType, skills, bio, experience } = req.body;
  const user = await User.findById(req.user.id);
  if (!user) return res.status(404).json({ message: "User not found" });
  if (name && name.trim().length >= 2) user.name = name.trim();
  if (["Student", "Working Professional", "Knowledge Contributor", "Admin"].includes(userType)) {
    user.userType = userType;
  }
  if (skills !== undefined) {
    user.skills = (Array.isArray(skills) ? skills : String(skills).split(","))
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 15);
  }
  if (bio !== undefined) user.bio = String(bio).slice(0, 400);
  if (experience !== undefined) user.experience = String(experience).slice(0, 200);
  await user.save();
  res.json({ user: pub(user) });
});

router.get("/users", auth, async (req, res) => {
  res.json(await User.find().select("name email role userType skills bio experience reputation followers createdAt updatedAt").sort({ createdAt: -1 }));
});

router.get("/contributors", auth, async (req, res) => {
  const [users, answerCounts, acceptedCounts, resourceCounts] = await Promise.all([
    User.find({ isBanned: { $ne: true } }).select("name email role userType skills bio experience reputation followers createdAt updatedAt").sort({ reputation: -1, createdAt: -1 }),
    Answer.aggregate([{ $group: { _id: "$author", count: { $sum: 1 } } }]),
    Answer.aggregate([{ $match: { isAccepted: true } }, { $group: { _id: "$author", count: { $sum: 1 } } }]),
    KnowledgeResource.aggregate([{ $group: { _id: "$author", count: { $sum: 1 } } }]),
  ]);
  const aMap = new Map(answerCounts.map((x) => [String(x._id), x.count]));
  const acMap = new Map(acceptedCounts.map((x) => [String(x._id), x.count]));
  const rMap = new Map(resourceCounts.map((x) => [String(x._id), x.count]));

  res.json(users.map((u) => ({
    ...u.toObject(),
    answersCount: aMap.get(String(u._id)) || 0,
    helpfulCount: acMap.get(String(u._id)) || 0,
    resourcesCount: rMap.get(String(u._id)) || 0,
  })));
});

router.post("/users/:id/follow", auth, async (req, res) => {
  if (req.params.id === req.user.id) return res.status(400).json({ message: "Cannot follow yourself" });
  const [me, target] = await Promise.all([User.findById(req.user.id), User.findById(req.params.id)]);
  if (!target) return res.status(404).json({ message: "User not found" });
  const idx = me.following.findIndex((id) => String(id) === String(target._id));
  const following = idx === -1;
  if (following) {
    me.following.push(target._id);
    target.followers.push(me._id);
    const notif = await Notification.create({
      recipient: target._id,
      actor: me._id,
      type: "follow",
      message: `${me.name} started following your contributions.`,
      link: "contributors",
    });
    req.app.get("io").to(`user:${target._id}`).emit("notification:new", notif);
  } else {
    me.following.splice(idx, 1);
    target.followers = target.followers.filter((id) => String(id) !== String(me._id));
  }
  await Promise.all([me.save(), target.save()]);
  res.json({ following, followersCount: target.followers.length });
});

module.exports = { router, auth, adminOnly };
