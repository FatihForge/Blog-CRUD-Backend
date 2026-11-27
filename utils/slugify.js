const crypto = require("crypto");

const createSlug = (text, withSuffix = false) => {
    const base = String(text || "")
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9\s-]/g, "")
        .replace(/\s+/g, "-")
        .replace(/-+/g, "-")
        .replace(/^-|-$/g, "");

    const cleanBase = base || "item";
    if (!withSuffix) return cleanBase;

    const suffix = crypto.randomBytes(3).toString("hex");
    return `${cleanBase}-${suffix}`;
};

const estimateReadTime = (content) => {
    const words = String(content || "")
        .trim()
        .split(/\s+/)
        .filter(Boolean).length;
    return Math.max(1, Math.ceil(words / 200));
};

module.exports = { createSlug, estimateReadTime };
