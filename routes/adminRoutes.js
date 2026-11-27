const express = require("express");
const adminController = require("../controllers/adminController");
const { authenticate } = require("../middlewares/authMiddleware");
const { authorize } = require("../middlewares/roleMiddleware");
const validate = require("../middlewares/validateMiddleware");
const { userIdParamSchema } = require("../validators/userValidator");
const {
    listAdminUsersSchema,
    updateUserRoleSchema,
    updateUserStatusSchema,
    reviewWriterRequestSchema,
    listAdminBlogsSchema,
    toggleFeatureBlogSchema,
} = require("../validators/adminValidator");

const router = express.Router();

router.use(authenticate, authorize("admin"));

router.get("/stats", adminController.getDashboardStats);

router.get("/users", validate(listAdminUsersSchema), adminController.getAllUsers);
router.get("/users/:id", validate(userIdParamSchema), adminController.getUserById);
router.patch(
    "/users/:id/role",
    validate(updateUserRoleSchema),
    adminController.updateUserRole
);
router.patch(
    "/users/:id/status",
    validate(updateUserStatusSchema),
    adminController.updateUserStatus
);
router.delete("/users/:id", validate(userIdParamSchema), adminController.deleteUser);

router.get("/writer-requests", adminController.getWriterRequests);
router.patch(
    "/writer-requests/:userId",
    validate(reviewWriterRequestSchema),
    adminController.reviewWriterRequest
);

router.get("/blogs", validate(listAdminBlogsSchema), adminController.getAllBlogsAdmin);
router.patch(
    "/blogs/:id/feature",
    validate(toggleFeatureBlogSchema),
    adminController.toggleFeatureBlog
);

module.exports = router;
