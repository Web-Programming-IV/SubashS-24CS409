const router = require("express").Router();
const { Entry, User, Activity } = require("./models");
const { auth } = require("./auth");
router.use(auth);

const tagsOf = (t) => [...new Set((Array.isArray(t) ? t : String(t || "").split(","))
  .map((s) => s.trim().toLowerCase()).filter(Boolean))].slice(0, 8);

const stripHtml = (s) => String(s || "").replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();

const check = (b) => {
  const e = {};
  if (!String(b.title || "").trim()) e.title = "Title is required";
  if (stripHtml(b.content).length < 10) e.content = "Content must be at least 10 characters";
  return e;
};

async function logActivity(req, action, entry) {
  try {
    const act = await Activity.create({
      user: req.user.id,
      action,
      entryId: entry._id,
      entryTitle: entry.title,
      category: entry.category || "Note",
    });
    await act.populate("user", "name email role");
    req.app.get("io").emit("activity:new", act);
    return act;
  } catch {
    return null;
  }
}

// Search + filter + sort + pagination
router.get("/", async (req, res) => {
  const { q, category, tag, sort, bookmarked } = req.query;
  const page = Math.max(1, +req.query.page || 1), limit = Math.min(50, +req.query.limit || 9);
  const f = {};
  if (q) f.$text = { $search: q };
  if (category) f.category = category;
  if (tag) f.tags = String(tag).toLowerCase();
  if (bookmarked === "true") f.bookmarks = req.user.id;

  const sortMap = {
    newest: { createdAt: -1 },
    oldest: { createdAt: 1 },
    popular: { views: -1, createdAt: -1 },
  };
  const sortObj = q ? { score: { $meta: "textScore" } } : (sortMap[sort] || sortMap.newest);
  const proj = q ? { score: { $meta: "textScore" } } : {};

  const [items, total] = await Promise.all([
    Entry.find(f, proj).sort(sortObj).skip((page - 1) * limit).limit(limit).populate("author", "name email role"),
    Entry.countDocuments(f),
  ]);
  res.json({ items, total, page, pages: Math.ceil(total / limit) });
});

// Aggregation pipelines + workspace stats
router.get("/stats", async (req, res) => {
  const now = Date.now();
  const week = new Date(now - 7 * 864e5);
  const twoWeeks = new Date(now - 14 * 864e5);

  const [byCategory, topTags, perDay, total, thisWeek, prevWeek, teamCount, recentActivity] = await Promise.all([
    Entry.aggregate([{ $group: { _id: "$category", count: { $sum: 1 } } }, { $sort: { count: -1 } }]),
    Entry.aggregate([{ $unwind: "$tags" }, { $group: { _id: "$tags", count: { $sum: 1 } } }, { $sort: { count: -1 } }, { $limit: 8 }]),
    Entry.aggregate([
      { $match: { createdAt: { $gte: week } } },
      { $group: { _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } }, count: { $sum: 1 } } },
      { $sort: { _id: 1 } },
    ]),
    Entry.countDocuments(),
    Entry.countDocuments({ createdAt: { $gte: week } }),
    Entry.countDocuments({ createdAt: { $gte: twoWeeks, $lt: week } }),
    User.countDocuments(),
    Activity.find().sort({ createdAt: -1 }).limit(20).populate("user", "name email role"),
  ]);
  res.json({ byCategory, topTags, perDay, total, thisWeek, prevWeek, teamCount, recentActivity });
});

router.post("/", async (req, res) => {
  const errors = check(req.body);
  if (Object.keys(errors).length) return res.status(400).json({ message: "Validation failed", errors });
  const e = await Entry.create({
    title: req.body.title,
    content: req.body.content,
    category: req.body.category,
    tags: tagsOf(req.body.tags),
    author: req.user.id,
  });
  await e.populate("author", "name email role");
  await logActivity(req, "created", e);
  req.app.get("io").emit("entry:new", e);
  res.status(201).json(e);
});

router.post("/:id/view", async (req, res) => {
  const e = await Entry.findByIdAndUpdate(req.params.id, { $inc: { views: 1 } }, { new: true });
  if (!e) return res.status(404).json({ message: "Entry not found" });
  res.json({ views: e.views });
});

router.post("/:id/bookmark", async (req, res) => {
  const e = await Entry.findById(req.params.id);
  if (!e) return res.status(404).json({ message: "Entry not found" });
  const idx = e.bookmarks.findIndex((id) => String(id) === req.user.id);
  const bookmarked = idx === -1;
  if (bookmarked) e.bookmarks.push(req.user.id);
  else e.bookmarks.splice(idx, 1);
  await e.save();
  if (bookmarked) await logActivity(req, "bookmarked", e);
  res.json({ bookmarked, bookmarks: e.bookmarks });
});

async function owned(req, res) {
  const e = await Entry.findById(req.params.id);
  if (!e) { res.status(404).json({ message: "Entry not found" }); return null; }
  if (String(e.author) !== req.user.id && req.user.role !== "admin") { res.status(403).json({ message: "Not allowed" }); return null; }
  return e;
}

router.put("/:id", async (req, res) => {
  const errors = check(req.body);
  if (Object.keys(errors).length) return res.status(400).json({ message: "Validation failed", errors });
  const e = await owned(req, res); if (!e) return;
  Object.assign(e, { title: req.body.title, content: req.body.content, category: req.body.category, tags: tagsOf(req.body.tags) });
  await e.save();
  await e.populate("author", "name email role");
  await logActivity(req, "updated", e);
  req.app.get("io").emit("entry:changed");
  res.json(e);
});

router.delete("/:id", async (req, res) => {
  const e = await owned(req, res); if (!e) return;
  await logActivity(req, "deleted", e);
  await e.deleteOne();
  req.app.get("io").emit("entry:changed");
  res.json({ ok: true });
});

module.exports = router;
