"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_1 = require("../middleware/auth");
const router = (0, express_1.Router)();
// Minimal booking stub for later extension
router.post("/", auth_1.verifyJwt, (0, auth_1.requireRole)("user"), async (_req, res) => {
    // TODO: create booking, link to provider, user, and payment intent
    return res.status(201).json({ status: "booking_created_stub" });
});
exports.default = router;
//# sourceMappingURL=bookings.routes.js.map