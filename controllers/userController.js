const User = require("../models/user");
const Blog = require("../models/blog");
const ApiError = require("../utils/ApiError");
const asyncHandler = require("../utils/asyncHandler");
const { sendResponse } = require("../utils/ApiResponse");
const { getPagination, buildPaginationMeta } = require("../utils/pagination");

const getMe = asyncHandler(async (req, res) => {
    const user = await User.findById(req.user._id).select("-bookmarks");
    if (!user) {
        throw new ApiError(404, "User not found.");
    }
    sendResponse(res, 200, "Profile fetched successfully", { user });
});

const updateMe = asyncHandler(async (req, res) => {
    const allowedUpdates = {};
    if (req.body.name !== undefined) allowedUpdates.name = req.body.name;
    if (req.body.bio !== undefined) allowedUpdates.bio = req.body.bio;
    if (req.body.avatar !== undefined) allowedUpdates.avatar = req.body.avatar;

    const user = await User.findByIdAndUpdate(
        req.user._id,
        { $set: allowedUpdates },
        { returnDocument: "after", runValidators: true }
    ).select("-bookmarks");

    if (!user) {
        throw new ApiError(404, "User not found.");
    }

    sendResponse(res, 200, "Profile updated successfully", { user });
});

const deleteMe = asyncHandler(async (req, res) => {
    const user = await User.findById(req.user._id).select("+refreshTokens");
    if (!user) {
        throw new ApiError(404, "User not found.");
    }

    user.isActive = false;
    user.refreshTokens = [];
    user.tokenVersion = (user.tokenVersion || 0) + 1;
    await user.save();

    res.clearCookie("refreshToken", { path: "/api/v1/auth" });
    sendResponse(res, 200, "Account deactivated successfully");
});

const requestWriterRole = asyncHandler(async (req, res) => {
    const user = await User.findById(req.user._id);
    if (!user) {
        throw new ApiError(404, "User not found.");
    }

    if (user.role === "writer" || user.role === "admin") {
        throw new ApiError(400, `You already have ${user.role} privileges.`);
    }

    if (user.writerRequest?.status === "pending") {
        throw new ApiError(409, "Your writer request is already pending admin review.");
    }

    user.writerRequest = {
        status: "pending",
        reason: req.body.reason,
        requestedAt: new Date(),
    };
    await user.save();

    sendResponse(res, 200, "Writer role request submitted for admin review", {
        writerRequest: user.writerRequest,
    });
});

const getMyBookmarks = asyncHandler(async (req, res) => {
    const user = await User.findById(req.user._id).populate({
        path: "bookmarks",
        match: { status: "published" },
        select: "title slug summary coverImage category tags author publishedAt readTime views likesCount commentsCount",
        populate: [
            { path: "author", select: "name avatar role" },
            { path: "category", select: "name slug" },
        ],
    });

    if (!user) {
        throw new ApiError(404, "User not found.");
    }

    sendResponse(res, 200, "Bookmarks fetched successfully", {
        bookmarks: user.bookmarks,
    });
});

const getPublicProfile = asyncHandler(async (req, res) => {
    const user = await User.findOne({ _id: req.params.id, isActive: true }).select(
        "name bio avatar role createdAt"
    );

    if (!user) {
        throw new ApiError(404, "User not found.");
    }

    const { page, limit, skip } = getPagination(req.query);
    const filter = { author: user._id, status: "published" };

    const [blogs, totalItems] = await Promise.all([
        Blog.find(filter)
            .sort({ publishedAt: -1 })
            .skip(skip)
            .limit(limit)
            .select("title slug summary coverImage category tags publishedAt readTime views likesCount commentsCount")
            .populate("category", "name slug"),
        Blog.countDocuments(filter),
    ]);

    sendResponse(
        res,
        200,
        "Public profile fetched successfully",
        { user, blogs },
        buildPaginationMeta({ page, limit, totalItems })
    );
});

module.exports = {
    getMe,
    updateMe,
    deleteMe,
    requestWriterRole,
    getMyBookmarks,
    getPublicProfile,
};
