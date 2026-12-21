const router = require("express").Router();
const {
  User, Category, Question, Answer, KnowledgeResource, Comment, Notification, Report, Activity,
} = require("./models");
const { auth, adminOnly } = require("./auth");
const { upload } = require("./upload");

router.use(auth);

// File upload endpoint (returns attachment metadata)
router.post("/upload", upload.single("file"), (req, res) => {
  if (!req.file) return res.status(400).json({ message: "No file uploaded" });
  res.status(201).json({
    url: `/uploads/${req.file.filename}`,
    name: req.file.originalname,
    mime: req.file.mimetype,
    size: req.file.size,
  });
});

// Categories
router.get("/categories", async (req, res) => {
  res.json(await Category.find().sort({ group: 1, name: 1 }));
});

// Main Dashboard aggregated stats
router.get("/dashboard", async (req, res) => {
  const uid = req.user.id;
  const [
    totalQuestions,
    totalSolutions,
    myQuestions,
    myAnswers,
    pendingQuestions,
    solvedQuestions,
    activeContributors,
    recentQuestions,
    latestSolutions,
    recommendedResources,
    popularContributors,
    trendingTags,
    recentActivity,
    questionsByCategory,
  ] = await Promise.all([
    Question.countDocuments(),
    Answer.countDocuments(),
    Question.countDocuments({ author: uid }),
    Answer.countDocuments({ author: uid }),
    Question.countDocuments({ status: { $in: ["Open", "In Progress"] } }),
    Question.countDocuments({ status: "Solved" }),
    User.countDocuments({ isBanned: { $ne: true } }),
    Question.find().sort({ createdAt: -1 }).limit(5).populate("author", "name userType"),
    Answer.find().sort({ createdAt: -1 }).limit(5).populate("author", "name userType").populate("question", "title status"),
    KnowledgeResource.find().sort({ views: -1, createdAt: -1 }).limit(4).populate("author", "name userType"),
    User.find({ isBanned: { $ne: true } }).sort({ reputation: -1 }).limit(5).select("name userType skills reputation"),
    Question.aggregate([{ $unwind: "$tags" }, { $group: { _id: "$tags", count: { $sum: 1 } } }, { $sort: { count: -1 } }, { $limit: 10 }]),
    Activity.find().sort({ createdAt: -1 }).limit(15).populate("user", "name userType"),
    Question.aggregate([{ $group: { _id: "$category", count: { $sum: 1 } } }, { $sort: { count: -1 } }, { $limit: 8 }]),
  ]);

  res.json({
    counts: {
      totalQuestions,
      totalSolutions,
      myQuestions,
      myAnswers,
      pendingQuestions,
      solvedQuestions,
      activeContributors,
    },
    recentQuestions,
    latestSolutions,
    recommendedResources,
    popularContributors,
    trendingTags,
    recentActivity,
    questionsByCategory,
  });
});

// Comments
router.get("/comments/:targetType/:targetId", async (req, res) => {
  const comments = await Comment.find({ targetType: req.params.targetType, targetId: req.params.targetId })
    .sort({ createdAt: 1 })
    .populate("author", "name userType");
  res.json(comments);
});

router.post("/comments", async (req, res) => {
  const { targetType, targetId, text = "" } = req.body;
  if (!text.trim()) return res.status(400).json({ message: "Comment cannot be empty" });
  const c = await Comment.create({ targetType, targetId, author: req.user.id, text: text.trim() });
  await c.populate("author", "name userType");
  res.status(201).json(c);
});

// Notifications
router.get("/notifications", async (req, res) => {
  const items = await Notification.find({ recipient: req.user.id }).sort({ createdAt: -1 }).limit(30).populate("actor", "name");
  res.json(items);
});

router.post("/notifications/read-all", async (req, res) => {
  await Notification.updateMany({ recipient: req.user.id, read: false }, { $set: { read: true } });
  res.json({ ok: true });
});

// Reports
router.post("/reports", async (req, res) => {
  const { targetType, targetId, reason = "" } = req.body;
  if (reason.trim().length < 5) return res.status(400).json({ message: "Please provide a reason (min 5 chars)" });
  const r = await Report.create({ targetType, targetId, reason: reason.trim(), reporter: req.user.id });
  res.status(201).json(r);
});

// Admin Moderation Panel
router.get("/admin/overview", adminOnly, async (req, res) => {
  const [users, categories, reports, activity] = await Promise.all([
    User.find().select("name email role userType reputation isBanned createdAt").sort({ createdAt: -1 }),
    Category.find().sort({ group: 1, name: 1 }),
    Report.find().sort({ createdAt: -1 }).populate("reporter", "name email"),
    Activity.find().sort({ createdAt: -1 }).limit(25).populate("user", "name email"),
  ]);
  res.json({ users, categories, reports, activity });
});

router.patch("/admin/users/:id", adminOnly, async (req, res) => {
  const { role, userType, isBanned } = req.body;
  const u = await User.findById(req.params.id);
  if (!u) return res.status(404).json({ message: "User not found" });
  if (["user", "admin"].includes(role)) u.role = role;
  if (["Student", "Working Professional", "Knowledge Contributor", "Admin"].includes(userType)) u.userType = userType;
  if (typeof isBanned === "boolean") u.isBanned = isBanned;
  await u.save();
  res.json({ ok: true, user: u });
});

router.post("/admin/categories", adminOnly, async (req, res) => {
  const { name = "", group = "General" } = req.body;
  if (!name.trim()) return res.status(400).json({ message: "Category name required" });
  const slug = name.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
  const cat = await Category.create({ name: name.trim(), slug, group });
  res.status(201).json(cat);
});

router.delete("/admin/categories/:id", adminOnly, async (req, res) => {
  await Category.findByIdAndDelete(req.params.id);
  res.json({ ok: true });
});

router.patch("/admin/reports/:id", adminOnly, async (req, res) => {
  const { status, removeContent } = req.body;
  const report = await Report.findById(req.params.id);
  if (!report) return res.status(404).json({ message: "Report not found" });
  if (["pending", "resolved", "dismissed"].includes(status)) report.status = status;
  await report.save();

  if (removeContent) {
    if (report.targetType === "Question") await Question.findByIdAndDelete(report.targetId);
    if (report.targetType === "Answer") await Answer.findByIdAndDelete(report.targetId);
    if (report.targetType === "Resource") await KnowledgeResource.findByIdAndDelete(report.targetId);
    if (report.targetType === "Comment") await Comment.findByIdAndDelete(report.targetId);
  }
  res.json({ ok: true, report });
});

module.exports = router;
