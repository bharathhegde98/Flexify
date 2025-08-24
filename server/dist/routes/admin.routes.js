"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_1 = require("../middleware/auth");
const Provider_1 = require("../models/Provider");
const router = (0, express_1.Router)();
// Admin: verify provider
router.post("/providers/:id/verify", auth_1.verifyJwt, (0, auth_1.requireRole)("admin"), async (req, res) => {
    const { id } = req.params;
    const doc = await Provider_1.ProviderModel.findByIdAndUpdate(id, { verified: true }, { new: true });
    if (!doc)
        return res.status(404).json({ error: "Not found" });
    return res.json(doc);
});
// Admin: list unverified
router.get("/providers/pending", auth_1.verifyJwt, (0, auth_1.requireRole)("admin"), async (_req, res) => {
    const docs = await Provider_1.ProviderModel.find({ verified: false }).limit(200);
    return res.json(docs);
});
exports.default = router;
//# sourceMappingURL=admin.routes.js.map