const mongoose = require("mongoose");

const BLOG_STATUSES = ["draft", "published", "archived"];

const blogSchema = new mongoose.Schema(
    {
        title: {
            type: String,
            required: [true, "Blog title is required"],
            trim: true,
            minlength: [5, "Title must be at least 5 characters"],
            maxlength: [150, "Title cannot exceed 150 characters"],
        },
        slug: {
            type: String,
            required: true,
            unique: true,
            lowercase: true,
            trim: true,
        },
        summary: {
            type: String,
            trim: true,
            maxlength: [300, "Summary cannot exceed 300 characters"],
            default: "",
        },
        content: {
            type: String,
            required: [true, "Blog content is required"],
            trim: true,
            minlength: [20, "Content must be at least 20 characters"],
        },
        coverImage: {
            type: String,
            trim: true,
            default: "",
        },
        category: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Category",
            default: null,
        },
        tags: {
            type: [String],
            default: [],
            set: (tags) =>
                Array.from(
                    new Set(
                        (tags || [])
                            .map((tag) => String(tag).trim().toLowerCase())
                            .filter(Boolean)
                    )
                ).slice(0, 10),
        },
        author: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: [true, "Author is required"],
        },
        status: {
            type: String,
            enum: BLOG_STATUSES,
            default: "draft",
        },
        publishedAt: {
            type: Date,
            default: null,
        },
        isFeatured: {
            type: Boolean,
            default: false,
        },
        readTime: {
            type: Number,
            default: 1,
            min: 1,
        },
        views: {
            type: Number,
            default: 0,
            min: 0,
        },
        likes: {
            type: [
                {
                    type: mongoose.Schema.Types.ObjectId,
                    ref: "User",
                },
            ],
            default: [],
            select: false,
        },
        likesCount: {
            type: Number,
            default: 0,
            min: 0,
        },
        commentsCount: {
            type: Number,
            default: 0,
            min: 0,
        },
    },
    {
        timestamps: true,
    }
);

blogSchema.index({ status: 1, publishedAt: -1 });
blogSchema.index({ author: 1, status: 1, createdAt: -1 });
blogSchema.index({ category: 1, status: 1 });
blogSchema.index({ tags: 1 });
blogSchema.index({
    title: "text",
    summary: "text",
    content: "text",
    tags: "text",
});

const Blog = mongoose.model("Blog", blogSchema);

module.exports = Blog;
module.exports.BLOG_STATUSES = BLOG_STATUSES;

module.exports.BLOG_STATUSES = BLOG_STATUSES;