"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const stripe_1 = __importDefault(require("stripe"));
const auth_1 = require("../middleware/auth");
const router = (0, express_1.Router)();
const stripeSecret = process.env.STRIPE_SECRET_KEY;
const stripe = stripeSecret ? new stripe_1.default(stripeSecret) : undefined;
router.post("/create-intent", auth_1.verifyJwt, (0, auth_1.requireRole)("user"), async (req, res) => {
    if (!stripe)
        return res.status(501).json({ error: "Stripe not configured" });
    const { amount, currency } = req.body || {};
    if (!amount || !currency)
        return res.status(400).json({ error: "Missing amount/currency" });
    const intent = await stripe.paymentIntents.create({ amount, currency });
    return res.json({ clientSecret: intent.client_secret });
});
exports.default = router;
//# sourceMappingURL=payments.routes.js.map