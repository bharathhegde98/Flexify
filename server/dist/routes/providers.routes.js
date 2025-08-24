"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const zod_1 = require("zod");
const auth_1 = require("../middleware/auth");
const Provider_1 = require("../models/Provider");
const router = (0, express_1.Router)();
// Provider self onboarding (location, category, description)
const UpsertSchema = zod_1.z.object({
    category: zod_1.z.string().min(1),
    description: zod_1.z.string().optional(),
    location: zod_1.z.object({ lat: zod_1.z.number(), lng: zod_1.z.number() }),
});
router.post("/me", auth_1.verifyJwt, (0, auth_1.requireRole)("provider"), async (req, res) => {
    const parsed = UpsertSchema.safeParse(req.body);
    if (!parsed.success)
        return res.status(400).json({ error: parsed.error.flatten() });
    const { category, description, location } = parsed.data;
    const doc = await Provider_1.ProviderModel.findOneAndUpdate({ userId: req.user.userId }, { category, description, location: { type: "Point", coordinates: [location.lng, location.lat] } }, { upsert: true, new: true });
    return res.json(doc);
});
// Public: nearby search for verified providers
const NearbySchema = zod_1.z.object({
    lat: zod_1.z.coerce.number(),
    lng: zod_1.z.coerce.number(),
    radiusMeters: zod_1.z.coerce.number().default(5000),
    category: zod_1.z.string().optional(),
});
router.get("/nearby", async (req, res) => {
    const parsed = NearbySchema.safeParse(req.query);
    if (!parsed.success)
        return res.status(400).json({ error: parsed.error.flatten() });
    const { lat, lng, radiusMeters, category } = parsed.data;
    const match = { verified: true, available: true };
    if (category)
        match.category = category;
    const results = await Provider_1.ProviderModel.find({
        ...match,
        location: {
            $near: {
                $geometry: { type: "Point", coordinates: [lng, lat] },
                $maxDistance: radiusMeters,
            },
        },
    }).limit(100);
    return res.json(results);
});
exports.default = router;
//# sourceMappingURL=providers.routes.js.map