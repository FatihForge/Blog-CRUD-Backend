const express = require("express");
const blogController = require("../controllers/blogController");
const commentController = require("../controllers/commentController");
const { authenticate, optionalAuth } = require("../middlewares/authMiddleware");
const { authorize } = require("../middlewares/roleMiddleware");
const validate = require("../middlewares/validateMiddleware");
const {
    createBlogSchema,
    updateBlogSchema,
    updateBlogStatusSchema,
    blogIdParamSchema,
    listBlogsQuerySchema,
    myBlogsQuerySchema,
} = require("../validators/blogValidator");
const {
    createCommentSchema,
    listCommentsSchema,
} = require("../validators/commentValidator");

const router = express.Router();

router.get("/", validate(listBlogsQuerySchema), blogController.getBlogs);
router.get(
    "/my-blogs",
    authenticate,
    authorize("writer", "admin"),
    validate(myBlogsQuerySchema),
    blogController.getMyBlogs
);
router.post(
    "/",
    authenticate,
    authorize("writer", "admin"),
    validate(createBlogSchema),
    blogController.createBlog
);

router.get(
    "/:blogId/comments",
    optionalAuth,
    validate(listCommentsSchema),
    commentController.getBlogComments
);
router.post(
    "/:blogId/comments",
    authenticate,
    validate(createCommentSchema),
    commentController.createComment
);

router.get("/:idOrSlug", optionalAuth, blogController.getBlogByIdOrSlug);
router.patch(
    "/:id",
    authenticate,
    authorize("writer", "admin"),
    validate(updateBlogSchema),
    blogController.updateBlog
);
router.patch(
    "/:id/status",
    authenticate,
    authorize("writer", "admin"),
    validate(updateBlogStatusSchema),
    blogController.updateBlogStatus
);
router.delete(
    "/:id",
    authenticate,
    authorize("writer", "admin"),
    validate(blogIdParamSchema),
    blogController.deleteBlog
);

router.post(
    "/:id/like",
    authenticate,
    validate(blogIdParamSchema),
    blogController.toggleLikeBlog
);
router.post(
    "/:id/bookmark",
    authenticate,
    validate(blogIdParamSchema),
    blogController.toggleBookmarkBlog
);

module.exports = router;
