const router = require("express").Router();
const { Question, Answer, Comment, Notification, User, Activity } = require("./models");
const { auth } = require("./auth");

router.use(auth);

const listOf = (v) => [...new Set((Array.isArray(v) ? v : String(v || "").split(","))
  .map((s) => s.trim()).filter(Boolean))].slice(0, 10);

const tagsOf = (v) => listOf(v).map((s) => s.toLowerCase());

async function notify(req, recipientId, type, message, link = "") {
  if (!recipientId || String(recipientId) === req.user.id) return;
  try {
    const n = await Notification.create({ recipient: recipientId, actor: req.user.id, type, message, link });
    req.app.get("io").to(`user:${recipientId}`).emit("notification:new", n);
  } catch {}
}

// Browse & search questions
router.get("/", async (req, res) => {
  const { q, category, skill, status, difficulty, tag, unanswered, mine, bookmarked, sort } = req.query;
  const page = Math.max(1, +req.query.page || 1);
  const limit = Math.min(50, +req.query.limit || 10);
  const f = {};
  if (q) f.$text = { $search: q };
  if (category) f.category = category;
  if (skill) f.skillsRequired = new RegExp(String(skill), "i");
  if (status) f.status = status;
  if (difficulty) f.difficulty = difficulty;
  if (tag) f.tags = String(tag).toLowerCase();
  if (unanswered === "true") f.status = { $in: ["Open", "In Progress"] };
  if (mine === "true") f.author = req.user.id;
  if (bookmarked === "true") f.bookmarks = req.user.id;

  const sortMap = {
    newest: { createdAt: -1 },
    oldest: { createdAt: 1 },
    popular: { views: -1, createdAt: -1 },
  };
  const sortObj = q ? { score: { $meta: "textScore" } } : (sortMap[sort] || sortMap.newest);
  const proj = q ? { score: { $meta: "textScore" } } : {};

  const [items, total] = await Promise.all([
    Question.find(f, proj).sort(sortObj).skip((page - 1) * limit).limit(limit).populate("author", "name email role userType reputation"),
    Question.countDocuments(f),
  ]);

  const ids = items.map((x) => x._id);
  const counts = await Answer.aggregate([
    { $match: { question: { $in: ids } } },
    { $group: { _id: "$question", count: { $sum: 1 } } },
  ]);
  const cMap = new Map(counts.map((c) => [String(c._id), c.count]));

  res.json({
    items: items.map((x) => ({ ...x.toObject(), answersCount: cMap.get(String(x._id)) || 0 })),
    total,
    page,
    pages: Math.ceil(total / limit),
  });
});

// Knowledge Matching: suggest unanswered questions matching contributor's declared skills
router.get("/matched", async (req, res) => {
  const me = await User.findById(req.user.id).select("skills");
  const skills = me?.skills || [];
  const f = { status: { $in: ["Open", "In Progress"] } };
  if (skills.length) {
    const regexes = skills.map((s) => new RegExp(s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i"));
    f.$or = [{ skillsRequired: { $in: regexes } }, { category: { $in: regexes } }, { tags: { $in: skills.map((s) => s.toLowerCase()) } }];
  }
  const items = await Question.find(f).sort({ createdAt: -1 }).limit(6).populate("author", "name userType");
  res.json(items);
});

// Related Questions: recommend similar questions as user types a new request
router.get("/related", async (req, res) => {
  const q = String(req.query.q || "").trim();
  const category = String(req.query.category || "").trim();
  if (q.length < 3 && !category) return res.json([]);
  const words = q.split(/\s+/).filter((w) => w.length >= 3).slice(0, 5);
  const conds = [];
  if (words.length) {
    const rx = new RegExp(words.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|"), "i");
    conds.push({ title: rx }, { description: rx }, { tags: rx });
  }
  if (category) conds.push({ category });
  const items = await Question.find(conds.length ? { $or: conds } : {})
    .sort({ views: -1, createdAt: -1 })
    .limit(5)
    .select("title category status views createdAt");
  res.json(items);
});

// Question Details + Answers + Comments
router.get("/:id", async (req, res) => {
  const question = await Question.findByIdAndUpdate(req.params.id, { $inc: { views: 1 } }, { new: true })
    .populate("author", "name email role userType reputation skills");
  if (!question) return res.status(404).json({ message: "Question not found" });
  const [answers, comments] = await Promise.all([
    Answer.find({ question: question._id }).sort({ isAccepted: -1, createdAt: -1 }).populate("author", "name email role userType reputation skills"),
    Comment.find({ targetType: "Question", targetId: question._id }).sort({ createdAt: 1 }).populate("author", "name userType"),
  ]);
  res.json({ question, answers, comments });
});

// Ask for Help: submit a new question
router.post("/", async (req, res) => {
  const { title = "", description = "", category = "Website Development", skillsRequired, difficulty = "Beginner", userType, tags, attachments = [], visibility = "public" } = req.body;
  const errors = {};
  if (title.trim().length < 5) errors.title = "Title must be at least 5 characters";
  if (description.trim().length < 15) errors.description = "Please describe what you need help with (at least 15 characters)";
  if (Object.keys(errors).length) return res.status(400).json({ message: "Validation failed", errors });

  const q = await Question.create({
    title: title.trim(),
    description: description.trim(),
    category,
    skillsRequired: listOf(skillsRequired),
    difficulty,
    userType: userType || req.user.userType || "Student",
    tags: tagsOf(tags),
    attachments: Array.isArray(attachments) ? attachments : [],
    visibility,
    author: req.user.id,
  });
  await q.populate("author", "name email role userType reputation");
  await Activity.create({ user: req.user.id, action: "created", entryId: q._id, entryTitle: q.title, category: q.category });
  req.app.get("io").emit("question:new", q);
  res.status(201).json(q);
});

// Upload Solution / Answer
router.post("/:id/answers", async (req, res) => {
  const { explanation = "", codeSnippet = "", codeLanguage = "javascript", attachments = [], isAI = false } = req.body;
  if (explanation.trim().length < 10) {
    return res.status(400).json({ message: "Explanation must be at least 10 characters", errors: { explanation: "Explanation must be at least 10 characters" } });
  }
  const q = await Question.findById(req.params.id);
  if (!q) return res.status(404).json({ message: "Question not found" });

  const ans = await Answer.create({
    question: q._id,
    author: req.user.id,
    explanation: explanation.trim(),
    codeSnippet,
    codeLanguage,
    attachments: Array.isArray(attachments) ? attachments : [],
    isAI: Boolean(isAI),
  });
  await ans.populate("author", "name email role userType reputation skills");

  if (q.status === "Open" || q.status === "In Progress") {
    q.status = "Answered";
    await q.save();
  }
  await User.findByIdAndUpdate(req.user.id, { $inc: { reputation: 5 } });
  await Activity.create({ user: req.user.id, action: "answered", entryId: q._id, entryTitle: q.title, category: q.category });
  await notify(req, q.author, "answer", `${req.user.name} posted a solution to "${q.title}"`, `question:${q._id}`);
  req.app.get("io").emit("question:updated", { questionId: q._id });
  res.status(201).json(ans);
});

// Accept Solution & mark question Solved
router.post("/:id/answers/:aid/accept", async (req, res) => {
  const q = await Question.findById(req.params.id);
  if (!q) return res.status(404).json({ message: "Question not found" });
  if (String(q.author) !== req.user.id && req.user.role !== "admin") {
    return res.status(403).json({ message: "Only the question owner or admin can accept a solution" });
  }
  const ans = await Answer.findOne({ _id: req.params.aid, question: q._id });
  if (!ans) return res.status(404).json({ message: "Answer not found" });

  await Answer.updateMany({ question: q._id }, { $set: { isAccepted: false } });
  ans.isAccepted = true;
  await ans.save();

  q.acceptedAnswer = ans._id;
  q.status = "Solved";
  await q.save();

  await User.findByIdAndUpdate(ans.author, { $inc: { reputation: 25 } });
  await Activity.create({ user: req.user.id, action: "solved", entryId: q._id, entryTitle: q.title, category: q.category });
  await notify(req, ans.author, "accepted", `Your solution to "${q.title}" was marked as Accepted (+25 rep)!`, `question:${q._id}`);
  res.json({ ok: true, status: q.status, acceptedAnswer: ans._id });
});

// Like an Answer
router.post("/:id/answers/:aid/like", async (req, res) => {
  const ans = await Answer.findById(req.params.aid);
  if (!ans) return res.status(404).json({ message: "Answer not found" });
  const idx = ans.likes.findIndex((id) => String(id) === req.user.id);
  const liked = idx === -1;
  if (liked) {
    ans.likes.push(req.user.id);
    await User.findByIdAndUpdate(ans.author, { $inc: { reputation: 2 } });
  } else {
    ans.likes.splice(idx, 1);
  }
  await ans.save();
  res.json({ liked, likesCount: ans.likes.length });
});

// Update Question Status
router.patch("/:id/status", async (req, res) => {
  const { status } = req.body;
  if (!["Open", "In Progress", "Answered", "Solved", "Closed"].includes(status)) {
    return res.status(400).json({ message: "Invalid status" });
  }
  const q = await Question.findById(req.params.id);
  if (!q) return res.status(404).json({ message: "Question not found" });
  if (String(q.author) !== req.user.id && req.user.role !== "admin") {
    return res.status(403).json({ message: "Not allowed" });
  }
  q.status = status;
  await q.save();
  res.json({ status: q.status });
});

// Bookmark / Like / Delete Question
router.post("/:id/bookmark", async (req, res) => {
  const q = await Question.findById(req.params.id);
  if (!q) return res.status(404).json({ message: "Question not found" });
  const idx = q.bookmarks.findIndex((id) => String(id) === req.user.id);
  const bookmarked = idx === -1;
  if (bookmarked) q.bookmarks.push(req.user.id);
  else q.bookmarks.splice(idx, 1);
  await q.save();
  res.json({ bookmarked, bookmarks: q.bookmarks });
});

router.post("/:id/like", async (req, res) => {
  const q = await Question.findById(req.params.id);
  if (!q) return res.status(404).json({ message: "Question not found" });
  const idx = q.likes.findIndex((id) => String(id) === req.user.id);
  const liked = idx === -1;
  if (liked) q.likes.push(req.user.id);
  else q.likes.splice(idx, 1);
  await q.save();
  res.json({ liked, likes: q.likes });
});

router.put("/:id", async (req, res) => {
  const q = await Question.findById(req.params.id);
  if (!q) return res.status(404).json({ message: "Question not found" });
  if (String(q.author) !== req.user.id && req.user.role !== "admin") return res.status(403).json({ message: "Not allowed" });
  const { title, description, category, difficulty, skillsRequired, tags } = req.body;
  if (title && title.trim().length >= 5) q.title = title.trim();
  if (description && description.trim().length >= 15) q.description = description.trim();
  if (category) q.category = category;
  if (difficulty) q.difficulty = difficulty;
  if (skillsRequired !== undefined) q.skillsRequired = listOf(skillsRequired);
  if (tags !== undefined) q.tags = tagsOf(tags);
  await q.save();
  await q.populate("author", "name email role userType reputation");
  req.app.get("io").emit("question:updated", { questionId: q._id });
  res.json(q);
});

router.delete("/:id", async (req, res) => {
  const q = await Question.findById(req.params.id);
  if (!q) return res.status(404).json({ message: "Question not found" });
  if (String(q.author) !== req.user.id && req.user.role !== "admin") return res.status(403).json({ message: "Not allowed" });
  await Answer.deleteMany({ question: q._id });
  await q.deleteOne();
  res.json({ ok: true });
});

module.exports = router;
