const User = require("../models/user");
const Blog = require("../models/blog");
const Comment = require("../models/comment");
const Category = require("../models/category");
const ApiError = require("../utils/ApiError");
const asyncHandler = require("../utils/asyncHandler");
const { sendResponse } = require("../utils/ApiResponse");
const { getPagination, buildPaginationMeta } = require("../utils/pagination");

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const getDashboardStats = asyncHandler(async (req, res) => {
    const [
        usersByRole,
        blogsByStatus,
        totalComments,
        totalCategories,
        pendingWriterRequests,
        topBlogs,
    ] = await Promise.all([
        User.aggregate([{ $group: { _id: "$role", count: { $sum: 1 } } }]),
        Blog.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]),
        Comment.countDocuments(),
        Category.countDocuments(),
        User.countDocuments({ "writerRequest.status": "pending" }),
        Blog.find({ status: "published" })
            .sort({ views: -1 })
            .limit(5)
            .select("title slug views likesCount commentsCount")
            .populate("author", "name"),
    ]);

    sendResponse(res, 200, "Admin statistics fetched successfully", {
        usersByRole,
        blogsByStatus,
        totalComments,
        totalCategories,
        pendingWriterRequests,
        topBlogs,
    });
});

const getAllUsers = asyncHandler(async (req, res) => {
    const { page, limit, skip } = getPagination(req.query);
    const filter = {};

    if (req.query.role) filter.role = req.query.role;
    if (req.query.isActive !== undefined) {
        filter.isActive = req.query.isActive === "true";
    }
    if (req.query.q) {
        const regex = new RegExp(escapeRegex(String(req.query.q)), "i");
        filter.$or = [{ name: regex }, { email: regex }];
    }

    const [users, totalItems] = await Promise.all([
        User.find(filter)
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit)
            .select("-bookmarks"),
        User.countDocuments(filter),
    ]);

    sendResponse(
        res,
        200,
        "Users fetched successfully",
        { users },
        buildPaginationMeta({ page, limit, totalItems })
    );
});

const getUserById = asyncHandler(async (req, res) => {
    const user = await User.findById(req.params.id).select("-bookmarks");
    if (!user) {
        throw new ApiError(404, "User not found.");
    }
    sendResponse(res, 200, "User fetched successfully", { user });
});

const updateUserRole = asyncHandler(async (req, res) => {
    const { id } = req.params;
    const { role } = req.body;

    if (req.user._id.equals(id) && role !== "admin") {
        throw new ApiError(400, "Admins cannot demote their own account.");
    }

    const user = await User.findById(id);
    if (!user) {
        throw new ApiError(404, "User not found.");
    }

    user.role = role;
    if (role === "writer" && user.writerRequest?.status === "pending") {
        user.writerRequest.status = "approved";
        user.writerRequest.reviewedAt = new Date();
        user.writerRequest.reviewedBy = req.user._id;
    }

    await user.save();

    sendResponse(res, 200, `User role updated to ${role}`, { user });
});

const updateUserStatus = asyncHandler(async (req, res) => {
    const { id } = req.params;
    const { isActive } = req.body;

    if (req.user._id.equals(id) && !isActive) {
        throw new ApiError(400, "Admins cannot deactivate their own account.");
    }

    const user = await User.findById(id).select("+refreshTokens");
    if (!user) {
        throw new ApiError(404, "User not found.");
    }

    user.isActive = isActive;
    if (!isActive) {
        user.refreshTokens = [];
        user.tokenVersion = (user.tokenVersion || 0) + 1;
    }

    await user.save();
    sendResponse(
        res,
        200,
        `User account ${isActive ? "activated" : "deactivated"}`,
        {
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role,
                isActive: user.isActive,
            },
        }
    );
});

const deleteUser = asyncHandler(async (req, res) => {
    const { id } = req.params;
    if (req.user._id.equals(id)) {
        throw new ApiError(400, "Admins cannot delete their own account.");
    }

    const user = await User.findByIdAndDelete(id);
    if (!user) {
        throw new ApiError(404, "User not found.");
    }

    sendResponse(res, 200, "User deleted successfully");
});

const getWriterRequests = asyncHandler(async (req, res) => {
    const { page, limit, skip } = getPagination(req.query);
    const status = req.query.status || "pending";
    const filter = { "writerRequest.status": status };

    const [users, totalItems] = await Promise.all([
        User.find(filter)
            .sort({ "writerRequest.requestedAt": -1 })
            .skip(skip)
            .limit(limit)
            .select("name email role writerRequest createdAt"),
        User.countDocuments(filter),
    ]);

    sendResponse(
        res,
        200,
        "Writer requests fetched successfully",
        { requests: users },
        buildPaginationMeta({ page, limit, totalItems })
    );
});

const reviewWriterRequest = asyncHandler(async (req, res) => {
    const { userId } = req.params;
    const { decision } = req.body;

    const user = await User.findById(userId);
    if (!user) {
        throw new ApiError(404, "User not found.");
    }

    if (user.writerRequest?.status !== "pending") {
        throw new ApiError(400, "This user does not have a pending writer request.");
    }

    user.writerRequest.status = decision;
    user.writerRequest.reviewedAt = new Date();
    user.writerRequest.reviewedBy = req.user._id;

    if (decision === "approved") {
        user.role = "writer";
    }

    await user.save();

    sendResponse(res, 200, `Writer request ${decision}`, {
        user: {
            id: user._id,
            name: user.name,
            email: user.email,
            role: user.role,
            writerRequest: user.writerRequest,
        },
    });
});

const getAllBlogsAdmin = asyncHandler(async (req, res) => {
    const { page, limit, skip } = getPagination(req.query);
    const filter = {};

    if (req.query.status) filter.status = req.query.status;
    if (req.query.author) filter.author = req.query.author;
    if (req.query.q) {
        const regex = new RegExp(escapeRegex(String(req.query.q)), "i");
        filter.$or = [{ title: regex }, { summary: regex }];
    }

    const [blogs, totalItems] = await Promise.all([
        Blog.find(filter)
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit)
            .select("-content")
            .populate("author", "name email role")
            .populate("category", "name slug"),
        Blog.countDocuments(filter),
    ]);

    sendResponse(
        res,
        200,
        "All blogs fetched successfully",
        { blogs },
        buildPaginationMeta({ page, limit, totalItems })
    );
});

const toggleFeatureBlog = asyncHandler(async (req, res) => {
    const blog = await Blog.findByIdAndUpdate(
        req.params.id,
        { $set: { isFeatured: req.body.isFeatured } },
        { returnDocument: "after" }
    );

    if (!blog) {
        throw new ApiError(404, "Blog not found.");
    }

    sendResponse(
        res,
        200,
        `Blog ${blog.isFeatured ? "featured" : "unfeatured"} successfully`,
        { blog }
    );
});

module.exports = {
    getDashboardStats,
    getAllUsers,
    getUserById,
    updateUserRole,
    updateUserStatus,
    deleteUser,
    getWriterRequests,
    reviewWriterRequest,
    getAllBlogsAdmin,
    toggleFeatureBlog,
};
