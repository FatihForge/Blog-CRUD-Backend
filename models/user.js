const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const env = require("../config/env");

const ROLES = ["user", "writer", "admin"];

const refreshTokenSchema = new mongoose.Schema(
    {
        tokenHash: { type: String, required: true },
        expiresAt: { type: Date, required: true },
        userAgent: { type: String, default: "" },
        ip: { type: String, default: "" },
        createdAt: { type: Date, default: Date.now },
    },
    { _id: false }
);

const userSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: [true, "Name is required"],
            trim: true,
            minlength: [2, "Name must be at least 2 characters"],
            maxlength: [80, "Name cannot exceed 80 characters"],
        },
        email: {
            type: String,
            required: [true, "Email is required"],
            unique: true,
            lowercase: true,
            trim: true,
            match: [/^\S+@\S+\.\S+$/, "Please provide a valid email address"],
        },
        password: {
            type: String,
            required: [true, "Password is required"],
            minlength: [8, "Password must be at least 8 characters"],
            select: false,
        },
        role: {
            type: String,
            enum: ROLES,
            default: "user",
        },
        bio: {
            type: String,
            trim: true,
            maxlength: [500, "Bio cannot exceed 500 characters"],
            default: "",
        },
        avatar: {
            type: String,
            trim: true,
            default: "",
        },
        isActive: {
            type: Boolean,
            default: true,
        },
        writerRequest: {
            status: {
                type: String,
                enum: ["none", "pending", "approved", "rejected"],
                default: "none",
            },
            reason: {
                type: String,
                trim: true,
                maxlength: 500,
                default: "",
            },
            requestedAt: Date,
            reviewedAt: Date,
            reviewedBy: {
                type: mongoose.Schema.Types.ObjectId,
                ref: "User",
            },
        },
        bookmarks: [
            {
                type: mongoose.Schema.Types.ObjectId,
                ref: "Blog",
            },
        ],
        refreshTokens: {
            type: [refreshTokenSchema],
            default: [],
            select: false,
        },
        tokenVersion: {
            type: Number,
            default: 0,
        },
        passwordChangedAt: Date,
        failedLoginAttempts: {
            type: Number,
            default: 0,
            select: false,
        },
        lockUntil: {
            type: Date,
            select: false,
        },
    },
    {
        timestamps: true,
    }
);

userSchema.index({ role: 1, isActive: 1 });
userSchema.index({ "writerRequest.status": 1 });

userSchema.pre("save", async function () {
    if (!this.isModified("password")) return;

    this.password = await bcrypt.hash(this.password, env.bcryptSaltRounds);
    if (!this.isNew) {
        this.passwordChangedAt = new Date(Date.now() - 1000);
    }
});

userSchema.methods.comparePassword = async function (candidatePassword) {
    return bcrypt.compare(candidatePassword, this.password);
};

userSchema.methods.isLocked = function () {
    return Boolean(this.lockUntil && this.lockUntil.getTime() > Date.now());
};

userSchema.methods.changedPasswordAfter = function (jwtIssuedAtSeconds) {
    if (!this.passwordChangedAt) return false;
    const changedTimestamp = Math.floor(this.passwordChangedAt.getTime() / 1000);
    return changedTimestamp > jwtIssuedAtSeconds;
};

const User = mongoose.model("User", userSchema);

module.exports = User;
module.exports.ROLES = ROLES;
