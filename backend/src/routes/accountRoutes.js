const express = require("express");
const { asyncHandler } = require("../middlewares/asyncHandler");
const { requireUserAuth } = require("../middlewares/auth");
const { authRateLimiter } = require("../middlewares/rateLimiters");
const {
  signupController,
  loginController,
  meController,
  logoutController,
  requestPasswordResetController,
  confirmPasswordResetController,
} = require("../controllers/accountController");

const router = express.Router();

router.post("/signup", authRateLimiter, asyncHandler(signupController));
router.post("/login", authRateLimiter, asyncHandler(loginController));
router.get("/me", requireUserAuth, asyncHandler(meController));
router.post("/logout", requireUserAuth, asyncHandler(logoutController));
router.post(
  "/password-reset/request",
  authRateLimiter,
  asyncHandler(requestPasswordResetController),
);
router.post(
  "/password-reset/confirm",
  authRateLimiter,
  asyncHandler(confirmPasswordResetController),
);

module.exports = router;
