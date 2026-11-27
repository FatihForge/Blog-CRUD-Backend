require("dotenv").config({ quiet: true });
const { connectDB, disconnectDB } = require("../config/db");
const User = require("../models/user");
const Category = require("../models/category");
const Blog = require("../models/blog");
const { createSlug, estimateReadTime } = require("../utils/slugify");

const seed = async () => {
    await connectDB();

    const adminEmail = process.env.SEED_ADMIN_EMAIL || "admin@bloghub.local";
    const adminPassword = process.env.SEED_ADMIN_PASSWORD || "Admin@123456";
    const writerEmail = process.env.SEED_WRITER_EMAIL || "writer@bloghub.local";
    const writerPassword = process.env.SEED_WRITER_PASSWORD || "Writer@123456";
    const readerEmail = process.env.SEED_USER_EMAIL || "reader@bloghub.local";
    const readerPassword = process.env.SEED_USER_PASSWORD || "Reader@123456";

    let admin = await User.findOne({ email: adminEmail });
    if (!admin) {
        admin = await User.create({
            name: process.env.SEED_ADMIN_NAME || "Super Admin",
            email: adminEmail,
            password: adminPassword,
            role: "admin",
            bio: "Platform administrator",
        });
        console.log(`Created admin: ${adminEmail}`);
    } else {
        console.log(`Admin already exists: ${adminEmail}`);
    }

    let writer = await User.findOne({ email: writerEmail });
    if (!writer) {
        writer = await User.create({
            name: "Demo Writer",
            email: writerEmail,
            password: writerPassword,
            role: "writer",
            bio: "Technical author writing about Node.js, databases, and API security.",
        });
        console.log(`Created writer: ${writerEmail}`);
    } else {
        console.log(`Writer already exists: ${writerEmail}`);
    }

    let reader = await User.findOne({ email: readerEmail });
    if (!reader) {
        reader = await User.create({
            name: "Demo Reader",
            email: readerEmail,
            password: readerPassword,
            role: "user",
            bio: "Curious reader",
        });
        console.log(`Created user: ${readerEmail}`);
    } else {
        console.log(`User already exists: ${readerEmail}`);
    }

    const defaultCategories = [
        { name: "Backend Engineering", description: "Node.js, Express, APIs, and architecture" },
        { name: "Security", description: "Authentication, RBAC, and web security best practices" },
        { name: "Databases", description: "MongoDB, Mongoose, indexing, and data modeling" },
    ];

    const categories = [];
    for (const cat of defaultCategories) {
        const slug = createSlug(cat.name);
        let doc = await Category.findOne({ slug });
        if (!doc) {
            doc = await Category.create({
                name: cat.name,
                slug,
                description: cat.description,
                createdBy: admin._id,
            });
            console.log(`Created category: ${cat.name}`);
        }
        categories.push(doc);
    }

    const existingBlogs = await Blog.countDocuments({ author: writer._id });
    if (existingBlogs === 0) {
        const content =
            "Building a production-grade blog backend requires layered architecture, strict input validation, JWT access and refresh token rotation, role-based access control, rate limiting, and thorough OpenAPI documentation with Swagger.";
        await Blog.create({
            title: "Building a Secure Blog Backend with Express 5 and MongoDB",
            slug: createSlug("Building a Secure Blog Backend with Express 5 and MongoDB", true),
            summary:
                "How to structure authentication, RBAC, NoSQL sanitization, and Swagger docs in Express 5.",
            content,
            category: categories[0]._id,
            tags: ["nodejs", "express", "mongodb", "security"],
            author: writer._id,
            status: "published",
            publishedAt: new Date(),
            isFeatured: true,
            readTime: estimateReadTime(content),
        });
        console.log("Created sample published blog post.");
    }

    await disconnectDB();
    console.log("Seeding complete.");
};

seed().catch((err) => {
    console.error("Seed failed:", err);
    process.exit(1);
});
