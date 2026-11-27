const Blog = require("../models/blog");
const Comment = require("../models/comment");
const ApiError = require("../utils/ApiError");
const asyncHandler = require("../utils/asyncHandler");
const { sendResponse } = require("../utils/ApiResponse");
const { getPagination, buildPaginationMeta } = require("../utils/pagination");

const getBlogComments = asyncHandler(async (req, res) => {
    const { blogId } = req.params;
    const blog = await Blog.findById(blogId).select("status author");

    if (!blog) {
        throw new ApiError(404, "Blog not found.");
    }

    const isOwnerOrAdmin =
        req.user &&
        (req.user.role === "admin" || blog.author.equals(req.user._id));

    if (blog.status !== "published" && !isOwnerOrAdmin) {
        throw new ApiError(404, "Blog not found.");
    }

    const { page, limit, skip } = getPagination(req.query);
    const filter = { blog: blogId };

    const [comments, totalItems] = await Promise.all([
        Comment.find(filter)
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit)
            .populate("author", "name avatar role"),
        Comment.countDocuments(filter),
    ]);

    sendResponse(
        res,
        200,
        "Comments fetched successfully",
        { comments },
        buildPaginationMeta({ page, limit, totalItems })
    );
});

const createComment = asyncHandler(async (req, res) => {
    const { blogId } = req.params;
    const { content, parentComment } = req.body;

    const blog = await Blog.findOne({ _id: blogId, status: "published" });
    if (!blog) {
        throw new ApiError(404, "Published blog not found.");
    }

    if (parentComment) {
        const parentExists = await Comment.exists({
            _id: parentComment,
            blog: blogId,
        });
        if (!parentExists) {
            throw new ApiError(404, "Parent comment not found on this blog.");
        }
    }

    const comment = await Comment.create({
        blog: blogId,
        author: req.user._id,
        content,
        parentComment: parentComment || null,
    });

    await Blog.updateOne({ _id: blogId }, { $inc: { commentsCount: 1 } });
    await comment.populate("author", "name avatar role");

    sendResponse(res, 201, "Comment added successfully", { comment });
});

const updateComment = asyncHandler(async (req, res) => {
    const comment = await Comment.findById(req.params.id);
    if (!comment) {
        throw new ApiError(404, "Comment not found.");
    }

    if (!comment.author.equals(req.user._id)) {
        throw new ApiError(403, "You can only edit your own comments.");
    }

    comment.content = req.body.content;
    comment.isEdited = true;
    await comment.save();
    await comment.populate("author", "name avatar role");

    sendResponse(res, 200, "Comment updated successfully", { comment });
});

const deleteComment = asyncHandler(async (req, res) => {
    const comment = await Comment.findById(req.params.id);
    if (!comment) {
        throw new ApiError(404, "Comment not found.");
    }

    const blog = await Blog.findById(comment.blog).select("author");
    const isCommentOwner = comment.author.equals(req.user._id);
    const isBlogOwner = blog && blog.author.equals(req.user._id);
    const isAdmin = req.user.role === "admin";

    if (!isCommentOwner && !isBlogOwner && !isAdmin) {
        throw new ApiError(403, "You do not have permission to delete this comment.");
    }

    const repliesDeleteResult = await Comment.deleteMany({
        parentComment: comment._id,
    });
    await Comment.deleteOne({ _id: comment._id });

    const totalDeleted = 1 + (repliesDeleteResult.deletedCount || 0);
    if (blog) {
        await Blog.updateOne(
            { _id: blog._id },
            { $inc: { commentsCount: -totalDeleted } }
        );
    }

    sendResponse(res, 200, "Comment deleted successfully", {
        deletedCount: totalDeleted,
    });
});

module.exports = {
    getBlogComments,
    createComment,
    updateComment,
    deleteComment,
};
