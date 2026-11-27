const express = require("express");
const categoryController = require("../controllers/categoryController");
const { authenticate } = require("../middlewares/authMiddleware");
const { authorize } = require("../middlewares/roleMiddleware");
const validate = require("../middlewares/validateMiddleware");
const {
    createCategorySchema,
    updateCategorySchema,
    categoryIdParamSchema,
} = require("../validators/categoryValidator");

const router = express.Router();

router.get("/", categoryController.getCategories);
router.post(
    "/",
    authenticate,
    authorize("admin"),
    validate(createCategorySchema),
    categoryController.createCategory
);
router.patch(
    "/:id",
    authenticate,
    authorize("admin"),
    validate(updateCategorySchema),
    categoryController.updateCategory
);
router.delete(
    "/:id",
    authenticate,
    authorize("admin"),
    validate(categoryIdParamSchema),
    categoryController.deleteCategory
);

module.exports = router;
