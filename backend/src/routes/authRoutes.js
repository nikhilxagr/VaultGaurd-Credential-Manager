const express = require("express");
const { asyncHandler } = require("../middlewares/asyncHandler");
const { requireVaultSession, requireUserAuth } = require("../middlewares/auth");
const { authRateLimiter } = require("../middlewares/rateLimiters");
const {
  setupVaultController,
  unlockVaultController,
  lockVaultController,
  vaultStatusController,
  vaultKdfParamsController,
} = require("../controllers/authController");

const router = express.Router();

router.use(requireUserAuth);

router.get("/status", asyncHandler(vaultStatusController));
router.get("/kdf-params", asyncHandler(vaultKdfParamsController));
router.post("/setup", authRateLimiter, asyncHandler(setupVaultController));
router.post("/unlock", authRateLimiter, asyncHandler(unlockVaultController));
router.post("/lock", requireVaultSession, asyncHandler(lockVaultController));

module.exports = router;
