const express = require("express");
const userController = require("../controllers/userController");
const { authenticate } = require("../middlewares/authMiddleware");
const validate = require("../middlewares/validateMiddleware");
const {
    updateProfileSchema,
    writerRequestSchema,
    userIdParamSchema,
} = require("../validators/userValidator");

const router = express.Router();

router.get("/me", authenticate, userController.getMe);
router.patch("/me", authenticate, validate(updateProfileSchema), userController.updateMe);
router.delete("/me", authenticate, userController.deleteMe);
router.post(
    "/me/writer-request",
    authenticate,
    validate(writerRequestSchema),
    userController.requestWriterRole
);
router.get("/me/bookmarks", authenticate, userController.getMyBookmarks);

router.get("/:id/profile", validate(userIdParamSchema), userController.getPublicProfile);

module.exports = router;
