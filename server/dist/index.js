"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const dotenv_1 = __importDefault(require("dotenv"));
const db_1 = require("./config/db");
const routes_1 = require("./routes");
const seedAdmin_1 = require("./utils/seedAdmin");
dotenv_1.default.config();
const app = (0, express_1.default)();
app.use((0, cors_1.default)({ origin: process.env.CLIENT_ORIGIN || "http://localhost:5173", credentials: true }));
app.use(express_1.default.json({ limit: "1mb" }));
app.get("/health", (_req, res) => {
    res.json({ status: "ok" });
});
app.use("/api/v1/auth", routes_1.authRouter);
app.use("/api/v1/providers", routes_1.providersRouter);
app.use("/api/v1/admin", routes_1.adminRouter);
app.use("/api/v1/uploads", routes_1.uploadRouter);
app.use("/api/v1/payments", routes_1.paymentsRouter);
app.use("/api/v1/bookings", routes_1.bookingsRouter);
const PORT = process.env.PORT ? Number(process.env.PORT) : 4000;
(async () => {
    // Attempt DB connection if MONGO_URI provided; otherwise continue in dev mode
    if (process.env.MONGO_URI) {
        await (0, db_1.connectDatabase)(process.env.MONGO_URI);
        await (0, seedAdmin_1.ensureAdminSeed)();
    }
    else {
        console.warn("MONGO_URI not set. Server will run without DB connection.");
    }
    app.listen(PORT, () => {
        console.log(`API listening on http://localhost:${PORT}`);
    });
})();
exports.default = app;
//# sourceMappingURL=index.js.map