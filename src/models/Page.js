// Page.js — a builder page document.
// A page is a tree of JSON "nodes" (the elements the user drags onto the canvas),
// each carrying a style object the CSS inspector edits. `nodes` is stored as Mixed
// so the element schema can evolve freely as new element types are added.
import mongoose, { Schema } from "mongoose";

const PageSchema = new Schema(
  {
    slug: { type: String, required: true, unique: true, index: true },
    title: { type: String, required: true },
    status: { type: String, enum: ["draft", "live"], default: "draft" },

    // theme/accent tweaks carried into the rendered page
    theme: { type: String, enum: ["dark", "light"], default: "dark" },
    accent: { type: [String], default: ["#8B5CF6", "#EC4899"] },

    // the element tree — every node is JSON we render by `tag`
    nodes: { type: Schema.Types.Mixed, default: [] },

    // creator-placed ad slots (the platform fills + monetizes these)
    ads: { type: [Schema.Types.Mixed], default: [] },

    ownerId: { type: String },
    views: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export default mongoose.models.Page || mongoose.model("Page", PageSchema);
