const express = require("express");
const commentController = require("../controllers/commentController");
const { authenticate } = require("../middlewares/authMiddleware");
const validate = require("../middlewares/validateMiddleware");
const {
    updateCommentSchema,
    commentIdParamSchema,
} = require("../validators/commentValidator");

const router = express.Router();

router.patch(
    "/:id",
    authenticate,
    validate(updateCommentSchema),
    commentController.updateComment
);
router.delete(
    "/:id",
    authenticate,
    validate(commentIdParamSchema),
    commentController.deleteComment
);

module.exports = router;
