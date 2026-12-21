const mongoose = require("mongoose");
const { Schema } = mongoose;

const attachmentSchema = new Schema({
  url: String,
  name: String,
  mime: String,
  size: Number,
}, { _id: false });

const User = mongoose.model("User", new Schema({
  name: { type: String, required: true, trim: true, minlength: 2 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true, select: false },
  role: { type: String, enum: ["user", "admin"], default: "user" },
  userType: {
    type: String,
    enum: ["Student", "Working Professional", "Knowledge Contributor", "Admin"],
    default: "Student",
  },
  skills: { type: [String], default: [] },
  bio: { type: String, default: "", maxlength: 400 },
  experience: { type: String, default: "", maxlength: 200 },
  reputation: { type: Number, default: 0 },
  completedResources: [{ type: Schema.Types.ObjectId, ref: "KnowledgeResource" }],
  followers: [{ type: Schema.Types.ObjectId, ref: "User" }],
  following: [{ type: Schema.Types.ObjectId, ref: "User" }],
  isBanned: { type: Boolean, default: false },
}, { timestamps: true }));

const Category = mongoose.model("Category", new Schema({
  name: { type: String, required: true, unique: true, trim: true },
  slug: { type: String, required: true, unique: true, lowercase: true },
  group: { type: String, default: "General" },
  description: { type: String, default: "" },
}, { timestamps: true }));

const questionSchema = new Schema({
  title: { type: String, required: true, trim: true, maxlength: 160 },
  description: { type: String, required: true },
  category: { type: String, default: "Website Development" },
  skillsRequired: { type: [String], default: [] },
  difficulty: { type: String, enum: ["Beginner", "Intermediate", "Advanced"], default: "Beginner" },
  userType: { type: String, default: "Student" },
  tags: { type: [String], default: [] },
  attachments: { type: [attachmentSchema], default: [] },
  status: { type: String, enum: ["Open", "In Progress", "Answered", "Solved", "Closed"], default: "Open" },
  visibility: { type: String, enum: ["public", "community"], default: "public" },
  author: { type: Schema.Types.ObjectId, ref: "User", required: true },
  acceptedAnswer: { type: Schema.Types.ObjectId, ref: "Answer", default: null },
  views: { type: Number, default: 0 },
  likes: [{ type: Schema.Types.ObjectId, ref: "User" }],
  bookmarks: [{ type: Schema.Types.ObjectId, ref: "User" }],
}, { timestamps: true });
questionSchema.index({ title: "text", description: "text", tags: "text", skillsRequired: "text", category: "text" });
const Question = mongoose.model("Question", questionSchema);

const Answer = mongoose.model("Answer", new Schema({
  question: { type: Schema.Types.ObjectId, ref: "Question", required: true },
  author: { type: Schema.Types.ObjectId, ref: "User", required: true },
  explanation: { type: String, required: true },
  codeSnippet: { type: String, default: "" },
  codeLanguage: { type: String, default: "javascript" },
  attachments: { type: [attachmentSchema], default: [] },
  isAccepted: { type: Boolean, default: false },
  isAI: { type: Boolean, default: false },
  likes: [{ type: Schema.Types.ObjectId, ref: "User" }],
  bookmarks: [{ type: Schema.Types.ObjectId, ref: "User" }],
}, { timestamps: true }));

const resourceSchema = new Schema({
  title: { type: String, required: true, trim: true, maxlength: 160 },
  description: { type: String, required: true },
  content: { type: String, default: "" },
  codeSnippet: { type: String, default: "" },
  codeLanguage: { type: String, default: "javascript" },
  category: { type: String, default: "Website Development" },
  difficulty: { type: String, enum: ["Beginner", "Intermediate", "Advanced"], default: "Beginner" },
  audience: { type: String, enum: ["All", "Student", "Professional"], default: "All" },
  resourceType: { type: String, enum: ["Tutorial", "Notes", "Source Code", "Project Report", "Template", "Guide"], default: "Tutorial" },
  tags: { type: [String], default: [] },
  attachments: { type: [attachmentSchema], default: [] },
  author: { type: Schema.Types.ObjectId, ref: "User", required: true },
  views: { type: Number, default: 0 },
  likes: [{ type: Schema.Types.ObjectId, ref: "User" }],
  bookmarks: [{ type: Schema.Types.ObjectId, ref: "User" }],
}, { timestamps: true });
resourceSchema.index({ title: "text", description: "text", content: "text", tags: "text", category: "text" });
const KnowledgeResource = mongoose.model("KnowledgeResource", resourceSchema);

const Comment = mongoose.model("Comment", new Schema({
  targetType: { type: String, enum: ["Question", "Answer", "Resource"], required: true },
  targetId: { type: Schema.Types.ObjectId, required: true },
  author: { type: Schema.Types.ObjectId, ref: "User", required: true },
  text: { type: String, required: true, trim: true, maxlength: 800 },
}, { timestamps: true }));

const Notification = mongoose.model("Notification", new Schema({
  recipient: { type: Schema.Types.ObjectId, ref: "User", required: true },
  actor: { type: Schema.Types.ObjectId, ref: "User" },
  type: { type: String, enum: ["answer", "comment", "accepted", "follow", "system"], default: "system" },
  message: { type: String, required: true },
  link: { type: String, default: "" },
  read: { type: Boolean, default: false },
}, { timestamps: true }));

const Report = mongoose.model("Report", new Schema({
  targetType: { type: String, enum: ["Question", "Answer", "Resource", "Comment"], required: true },
  targetId: { type: Schema.Types.ObjectId, required: true },
  reason: { type: String, required: true, trim: true, maxlength: 400 },
  reporter: { type: Schema.Types.ObjectId, ref: "User", required: true },
  status: { type: String, enum: ["pending", "resolved", "dismissed"], default: "pending" },
}, { timestamps: true }));

// Preserved legacy Entry & Activity models for backward compatibility
const entrySchema = new Schema({
  title: { type: String, required: true, trim: true, maxlength: 120 },
  content: { type: String, required: true },
  category: { type: String, enum: ["Solution", "Report", "Decision", "Note"], default: "Note" },
  tags: [String],
  author: { type: Schema.Types.ObjectId, ref: "User", required: true },
  bookmarks: [{ type: Schema.Types.ObjectId, ref: "User" }],
  views: { type: Number, default: 0 },
}, { timestamps: true });
entrySchema.index({ title: "text", content: "text", tags: "text" });
const Entry = mongoose.model("Entry", entrySchema);

const Activity = mongoose.model("Activity", new Schema({
  user: { type: Schema.Types.ObjectId, ref: "User", required: true },
  action: { type: String, enum: ["created", "updated", "deleted", "bookmarked", "answered", "solved"], required: true },
  entryId: { type: Schema.Types.ObjectId },
  entryTitle: { type: String, required: true },
  category: { type: String, default: "Note" },
}, { timestamps: true }));

const DEFAULT_CATEGORIES = [
  ["HTML", "Web & App"], ["CSS", "Web & App"], ["JavaScript", "Programming"], ["React.js", "Web & App"],
  ["Python", "Programming"], ["Java", "Programming"], ["C", "Programming"], ["C++", "Programming"],
  ["PHP", "Programming"], ["MySQL", "Data & AI"], ["MongoDB", "Data & AI"], ["Website Development", "Web & App"],
  ["App Development", "Web & App"], ["UI/UX Design", "Web & App"], ["Artificial Intelligence", "Data & AI"],
  ["Machine Learning", "Data & AI"], ["Data Science", "Data & AI"], ["Microsoft Excel", "Office & Career"],
  ["PowerPoint", "Office & Career"], ["Word", "Office & Career"], ["Digital Marketing", "Office & Career"],
  ["Communication Skills", "Office & Career"], ["Career Development", "Office & Career"],
  ["College Projects", "Student & Projects"], ["Office Work", "Office & Career"], ["Other Skills", "General"],
];

async function seedCategories() {
  if ((await Category.countDocuments()) > 0) return;
  await Category.insertMany(
    DEFAULT_CATEGORIES.map(([name, group]) => ({
      name,
      slug: name
        .replace(/\+\+/g, "-plus-plus")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, ""),
      group,
    })),
    { ordered: false }
  ).catch(() => {});
}

module.exports = {
  User,
  Category,
  Question,
  Answer,
  KnowledgeResource,
  Comment,
  Notification,
  Report,
  Entry,
  Activity,
  seedCategories,
};
