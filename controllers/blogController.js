const mongoose = require("mongoose");
const Blog = require("../models/blog");
const Category = require("../models/category");
const Comment = require("../models/comment");
const User = require("../models/user");
const ApiError = require("../utils/ApiError");
const asyncHandler = require("../utils/asyncHandler");
const { sendResponse } = require("../utils/ApiResponse");
const { createSlug, estimateReadTime } = require("../utils/slugify");
const { getPagination, buildPaginationMeta } = require("../utils/pagination");

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const assertCategoryExists = async (categoryId) => {
    if (!categoryId) return;
    const exists = await Category.exists({ _id: categoryId });
    if (!exists) {
        throw new ApiError(404, "Referenced category not found.");
    }
};

const assertOwnershipOrAdmin = (blog, user) => {
    const isOwner = blog.author.equals(user._id);
    const isAdmin = user.role === "admin";
    if (!isOwner && !isAdmin) {
        throw new ApiError(403, "You do not have permission to modify this blog.");
    }
};

const getBlogs = asyncHandler(async (req, res) => {
    const { page, limit, skip } = getPagination(req.query);
    const { q, category, tag, author, featured, sort } = req.query;

    const filter = { status: "published" };

    if (q) {
        const regex = new RegExp(escapeRegex(String(q)), "i");
        filter.$or = [{ title: regex }, { summary: regex }, { tags: regex }];
    }

    if (category) {
        if (mongoose.Types.ObjectId.isValid(category)) {
            filter.category = category;
        } else {
            const catDoc = await Category.findOne({ slug: String(category).toLowerCase() });
            if (!catDoc) {
                return sendResponse(
                    res,
                    200,
                    "Blogs fetched successfully",
                    { blogs: [] },
                    buildPaginationMeta({ page, limit, totalItems: 0 })
                );
            }
            filter.category = catDoc._id;
        }
    }

    if (tag) {
        filter.tags = String(tag).trim().toLowerCase();
    }

    if (author) {
        filter.author = author;
    }

    if (featured !== undefined) {
        filter.isFeatured = featured === "true";
    }

    const sortMap = {
        "-publishedAt": { publishedAt: -1, createdAt: -1 },
        publishedAt: { publishedAt: 1, createdAt: 1 },
        "-createdAt": { createdAt: -1 },
        createdAt: { createdAt: 1 },
        "-views": { views: -1 },
        "-likesCount": { likesCount: -1 },
    };
    const sortOrder = sortMap[sort] || { publishedAt: -1, createdAt: -1 };

    const [blogs, totalItems] = await Promise.all([
        Blog.find(filter)
            .sort(sortOrder)
            .skip(skip)
            .limit(limit)
            .select("-content")
            .populate("author", "name avatar role bio")
            .populate("category", "name slug"),
        Blog.countDocuments(filter),
    ]);

    sendResponse(
        res,
        200,
        "Blogs fetched successfully",
        { blogs },
        buildPaginationMeta({ page, limit, totalItems })
    );
});

const getMyBlogs = asyncHandler(async (req, res) => {
    const { page, limit, skip } = getPagination(req.query);
    const filter = { author: req.user._id };

    if (req.query.status) {
        filter.status = req.query.status;
    }

    const [blogs, totalItems] = await Promise.all([
        Blog.find(filter)
            .sort({ updatedAt: -1 })
            .skip(skip)
            .limit(limit)
            .populate("category", "name slug"),
        Blog.countDocuments(filter),
    ]);

    sendResponse(
        res,
        200,
        "Your blogs fetched successfully",
        { blogs },
        buildPaginationMeta({ page, limit, totalItems })
    );
});

const getBlogByIdOrSlug = asyncHandler(async (req, res) => {
    const { idOrSlug } = req.params;
    const query = mongoose.Types.ObjectId.isValid(idOrSlug)
        ? { _id: idOrSlug }
        : { slug: String(idOrSlug).toLowerCase() };

    const blog = await Blog.findOne(query)
        .select("+likes")
        .populate("author", "name avatar bio role")
        .populate("category", "name slug");

    if (!blog) {
        throw new ApiError(404, "Blog not found.");
    }

    const isOwnerOrAdmin =
        req.user &&
        (req.user.role === "admin" || blog.author._id.equals(req.user._id));

    if (blog.status !== "published" && !isOwnerOrAdmin) {
        throw new ApiError(404, "Blog not found.");
    }

    if (blog.status === "published") {
        blog.views += 1;
        await Blog.updateOne({ _id: blog._id }, { $inc: { views: 1 } });
    }

    const blogObj = blog.toObject();
    const isLiked = req.user
        ? (blog.likes || []).some((id) => id.equals(req.user._id))
        : false;
    const isBookmarked = req.user
        ? (req.user.bookmarks || []).some((id) => id.equals(blog._id))
        : false;
    delete blogObj.likes;

    sendResponse(res, 200, "Blog fetched successfully", {
        blog: {
            ...blogObj,
            isLiked,
            isBookmarked,
        },
    });
});

const createBlog = asyncHandler(async (req, res) => {
    const { title, summary, content, coverImage, category, tags, status } = req.body;

    await assertCategoryExists(category);

    const blogStatus = status || "draft";
    const blog = await Blog.create({
        title,
        slug: createSlug(title, true),
        summary: summary || content.slice(0, 180),
        content,
        coverImage: coverImage || "",
        category: category || null,
        tags: tags || [],
        author: req.user._id,
        status: blogStatus,
        publishedAt: blogStatus === "published" ? new Date() : null,
        readTime: estimateReadTime(content),
    });

    await blog.populate([
        { path: "author", select: "name avatar role" },
        { path: "category", select: "name slug" },
    ]);

    sendResponse(res, 201, "Blog created successfully", { blog });
});

const updateBlog = asyncHandler(async (req, res) => {
    const blog = await Blog.findById(req.params.id);
    if (!blog) {
        throw new ApiError(404, "Blog not found.");
    }

    assertOwnershipOrAdmin(blog, req.user);

    if (req.body.category !== undefined) {
        await assertCategoryExists(req.body.category);
        blog.category = req.body.category;
    }

    if (req.body.title !== undefined) blog.title = req.body.title;
    if (req.body.summary !== undefined) blog.summary = req.body.summary;
    if (req.body.content !== undefined) {
        blog.content = req.body.content;
        blog.readTime = estimateReadTime(req.body.content);
    }
    if (req.body.coverImage !== undefined) blog.coverImage = req.body.coverImage;
    if (req.body.tags !== undefined) blog.tags = req.body.tags;
    if (req.body.status !== undefined) {
        if (req.body.status === "published" && !blog.publishedAt) {
            blog.publishedAt = new Date();
        }
        blog.status = req.body.status;
    }

    await blog.save();
    await blog.populate([
        { path: "author", select: "name avatar role" },
        { path: "category", select: "name slug" },
    ]);

    sendResponse(res, 200, "Blog updated successfully", { blog });
});

const updateBlogStatus = asyncHandler(async (req, res) => {
    const blog = await Blog.findById(req.params.id);
    if (!blog) {
        throw new ApiError(404, "Blog not found.");
    }

    assertOwnershipOrAdmin(blog, req.user);

    blog.status = req.body.status;
    if (req.body.status === "published" && !blog.publishedAt) {
        blog.publishedAt = new Date();
    }

    await blog.save();
    sendResponse(res, 200, `Blog status updated to ${blog.status}`, { blog });
});

const deleteBlog = asyncHandler(async (req, res) => {
    const blog = await Blog.findById(req.params.id);
    if (!blog) {
        throw new ApiError(404, "Blog not found.");
    }

    assertOwnershipOrAdmin(blog, req.user);

    await Promise.all([
        Blog.deleteOne({ _id: blog._id }),
        Comment.deleteMany({ blog: blog._id }),
        User.updateMany(
            { bookmarks: blog._id },
            { $pull: { bookmarks: blog._id } }
        ),
    ]);

    sendResponse(res, 200, "Blog deleted successfully");
});

const toggleLikeBlog = asyncHandler(async (req, res) => {
    const blog = await Blog.findOne({
        _id: req.params.id,
        status: "published",
    }).select("+likes");

    if (!blog) {
        throw new ApiError(404, "Published blog not found.");
    }

    const userId = req.user._id;
    const alreadyLiked = blog.likes.some((id) => id.equals(userId));

    const update = alreadyLiked
        ? { $pull: { likes: userId }, $inc: { likesCount: -1 } }
        : { $addToSet: { likes: userId }, $inc: { likesCount: 1 } };

    const updated = await Blog.findByIdAndUpdate(blog._id, update, {
        returnDocument: "after",
    });

    sendResponse(
        res,
        200,
        alreadyLiked ? "Blog unliked" : "Blog liked",
        {
            liked: !alreadyLiked,
            likesCount: Math.max(0, updated.likesCount),
        }
    );
});

const toggleBookmarkBlog = asyncHandler(async (req, res) => {
    const blog = await Blog.findOne({
        _id: req.params.id,
        status: "published",
    }).select("_id");

    if (!blog) {
        throw new ApiError(404, "Published blog not found.");
    }

    const user = await User.findById(req.user._id);
    const alreadyBookmarked = (user.bookmarks || []).some((id) =>
        id.equals(blog._id)
    );

    const update = alreadyBookmarked
        ? { $pull: { bookmarks: blog._id } }
        : { $addToSet: { bookmarks: blog._id } };

    const updatedUser = await User.findByIdAndUpdate(req.user._id, update, {
        returnDocument: "after",
    });

    sendResponse(
        res,
        200,
        alreadyBookmarked ? "Bookmark removed" : "Blog bookmarked",
        {
            bookmarked: !alreadyBookmarked,
            bookmarksCount: updatedUser.bookmarks.length,
        }
    );
});

module.exports = {
    getBlogs,
    getMyBlogs,
    getBlogByIdOrSlug,
    createBlog,
    updateBlog,
    updateBlogStatus,
    deleteBlog,
    toggleLikeBlog,
    toggleBookmarkBlog,
};
