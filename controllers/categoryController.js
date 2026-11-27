const Category = require("../models/category");
const Blog = require("../models/blog");
const ApiError = require("../utils/ApiError");
const asyncHandler = require("../utils/asyncHandler");
const { sendResponse } = require("../utils/ApiResponse");
const { createSlug } = require("../utils/slugify");

const getCategories = asyncHandler(async (req, res) => {
    const categories = await Category.find().sort({ name: 1 });
    sendResponse(res, 200, "Categories fetched successfully", { categories });
});

const createCategory = asyncHandler(async (req, res) => {
    const { name, description } = req.body;
    const slug = createSlug(name);

    const existing = await Category.findOne({
        $or: [{ slug }, { name: { $regex: `^${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, $options: "i" } }],
    });

    if (existing) {
        throw new ApiError(409, "A category with this name already exists.");
    }

    const category = await Category.create({
        name,
        slug,
        description: description || "",
        createdBy: req.user._id,
    });

    sendResponse(res, 201, "Category created successfully", { category });
});

const updateCategory = asyncHandler(async (req, res) => {
    const category = await Category.findById(req.params.id);
    if (!category) {
        throw new ApiError(404, "Category not found.");
    }

    if (req.body.name !== undefined) {
        const slug = createSlug(req.body.name);
        const duplicate = await Category.findOne({
            _id: { $ne: category._id },
            slug,
        });
        if (duplicate) {
            throw new ApiError(409, "Another category with this name already exists.");
        }
        category.name = req.body.name;
        category.slug = slug;
    }

    if (req.body.description !== undefined) {
        category.description = req.body.description;
    }

    await category.save();
    sendResponse(res, 200, "Category updated successfully", { category });
});

const deleteCategory = asyncHandler(async (req, res) => {
    const category = await Category.findByIdAndDelete(req.params.id);
    if (!category) {
        throw new ApiError(404, "Category not found.");
    }

    await Blog.updateMany({ category: category._id }, { $set: { category: null } });

    sendResponse(res, 200, "Category deleted successfully", { category });
});

module.exports = {
    getCategories,
    createCategory,
    updateCategory,
    deleteCategory,
};
