const express = require("express");
const authController = require("../controllers/authController");
const { authenticate } = require("../middlewares/authMiddleware");
const { authLimiter } = require("../middlewares/rateLimitMiddleware");
const validate = require("../middlewares/validateMiddleware");
const {
    registerSchema,
    loginSchema,
    refreshTokenSchema,
    changePasswordSchema,
} = require("../validators/authValidator");

const router = express.Router();

router.post("/register", authLimiter, validate(registerSchema), authController.register);
router.post("/login", authLimiter, validate(loginSchema), authController.login);
router.post(
    "/refresh-token",
    authLimiter,
    validate(refreshTokenSchema),
    authController.refreshToken
);
router.post("/logout", authController.logout);
router.post("/logout-all", authenticate, authController.logoutAll);
router.patch(
    "/change-password",
    authenticate,
    validate(changePasswordSchema),
    authController.changePassword
);

module.exports = router;
