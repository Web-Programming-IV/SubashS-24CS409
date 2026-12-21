const router = require("express").Router();
const { KnowledgeResource, User, Activity } = require("./models");
const { auth } = require("./auth");

router.use(auth);

const tagsOf = (v) => [...new Set((Array.isArray(v) ? v : String(v || "").split(","))
  .map((s) => s.trim().toLowerCase()).filter(Boolean))].slice(0, 10);

router.get("/", async (req, res) => {
  const { q, category, difficulty, audience, resourceType, tag, bookmarked, mine, sort } = req.query;
  const page = Math.max(1, +req.query.page || 1);
  const limit = Math.min(50, +req.query.limit || 12);
  const f = {};
  if (q) f.$text = { $search: q };
  if (category) f.category = category;
  if (difficulty) f.difficulty = difficulty;
  if (audience && audience !== "All") f.audience = { $in: [audience, "All"] };
  if (resourceType) f.resourceType = resourceType;
  if (tag) f.tags = String(tag).toLowerCase();
  if (bookmarked === "true") f.bookmarks = req.user.id;
  if (mine === "true") f.author = req.user.id;

  const sortMap = {
    newest: { createdAt: -1 },
    oldest: { createdAt: 1 },
    popular: { views: -1, createdAt: -1 },
  };
  const sortObj = q ? { score: { $meta: "textScore" } } : (sortMap[sort] || sortMap.newest);
  const proj = q ? { score: { $meta: "textScore" } } : {};

  const [items, total] = await Promise.all([
    KnowledgeResource.find(f, proj).sort(sortObj).skip((page - 1) * limit).limit(limit).populate("author", "name email role userType reputation"),
    KnowledgeResource.countDocuments(f),
  ]);
  res.json({ items, total, page, pages: Math.ceil(total / limit) });
});

router.post("/", async (req, res) => {
  const { title = "", description = "", content = "", codeSnippet = "", codeLanguage = "javascript", category = "Website Development", difficulty = "Beginner", audience = "All", resourceType = "Tutorial", tags, attachments = [] } = req.body;
  const errors = {};
  if (title.trim().length < 4) errors.title = "Title must be at least 4 characters";
  if (description.trim().length < 10) errors.description = "Description must be at least 10 characters";
  if (Object.keys(errors).length) return res.status(400).json({ message: "Validation failed", errors });

  const r = await KnowledgeResource.create({
    title: title.trim(),
    description: description.trim(),
    content,
    codeSnippet,
    codeLanguage,
    category,
    difficulty,
    audience,
    resourceType,
    tags: tagsOf(tags),
    attachments: Array.isArray(attachments) ? attachments : [],
    author: req.user.id,
  });
  await r.populate("author", "name email role userType reputation");
  await User.findByIdAndUpdate(req.user.id, { $inc: { reputation: 10 } });
  await Activity.create({ user: req.user.id, action: "created", entryId: r._id, entryTitle: r.title, category: r.category });
  req.app.get("io").emit("resource:new", r);
  res.status(201).json(r);
});

router.post("/:id/view", async (req, res) => {
  const r = await KnowledgeResource.findByIdAndUpdate(req.params.id, { $inc: { views: 1 } }, { new: true });
  if (!r) return res.status(404).json({ message: "Resource not found" });
  res.json({ views: r.views });
});

router.post("/:id/complete", async (req, res) => {
  const user = await User.findById(req.user.id);
  const idx = user.completedResources.findIndex((id) => String(id) === req.params.id);
  const completed = idx === -1;
  if (completed) user.completedResources.push(req.params.id);
  else user.completedResources.splice(idx, 1);
  await user.save();
  res.json({ completed, completedResources: user.completedResources });
});

router.post("/:id/bookmark", async (req, res) => {
  const r = await KnowledgeResource.findById(req.params.id);
  if (!r) return res.status(404).json({ message: "Resource not found" });
  const idx = r.bookmarks.findIndex((id) => String(id) === req.user.id);
  const bookmarked = idx === -1;
  if (bookmarked) r.bookmarks.push(req.user.id);
  else r.bookmarks.splice(idx, 1);
  await r.save();
  res.json({ bookmarked, bookmarks: r.bookmarks });
});

router.post("/:id/like", async (req, res) => {
  const r = await KnowledgeResource.findById(req.params.id);
  if (!r) return res.status(404).json({ message: "Resource not found" });
  const idx = r.likes.findIndex((id) => String(id) === req.user.id);
  const liked = idx === -1;
  if (liked) r.likes.push(req.user.id);
  else r.likes.splice(idx, 1);
  await r.save();
  res.json({ liked, likes: r.likes });
});

router.delete("/:id", async (req, res) => {
  const r = await KnowledgeResource.findById(req.params.id);
  if (!r) return res.status(404).json({ message: "Resource not found" });
  if (String(r.author) !== req.user.id && req.user.role !== "admin") return res.status(403).json({ message: "Not allowed" });
  await r.deleteOne();
  res.json({ ok: true });
});

module.exports = router;
