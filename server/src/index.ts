import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { createServer } from "http";
import { connectDatabase } from "./config/db";
import { authRouter, providersRouter, adminRouter, uploadRouter, paymentsRouter, bookingsRouter, otpRouter } from "./routes";
import { ensureAdminSeed } from "./utils/seedAdmin";
import { SocketService } from "./services/socket";

dotenv.config();

const app = express();
const server = createServer(app);

// Initialize WebSocket service
const socketService = new SocketService(server);

// Make socket service available globally
(global as any).socketService = socketService;

app.use(cors({ origin: process.env.CLIENT_ORIGIN || "http://localhost:5173", credentials: true }));
app.use(express.json({ limit: "1mb" }));

app.get("/health", (_req, res) => {
	res.json({ status: "ok" });
});

app.use("/api/v1/auth", authRouter);
app.use("/api/v1/providers", providersRouter);
app.use("/api/v1/admin", adminRouter);
app.use("/api/v1/uploads", uploadRouter);
app.use("/api/v1/payments", paymentsRouter);
app.use("/api/v1/bookings", bookingsRouter);
app.use("/api/v1/otp", otpRouter);

const PORT = process.env.PORT ? Number(process.env.PORT) : 4000;

(async () => {
	// Attempt DB connection if MONGO_URI provided; otherwise continue in dev mode
	if (process.env.MONGO_URI) {
		await connectDatabase(process.env.MONGO_URI);
		await ensureAdminSeed();
	} else {
		console.warn("MONGO_URI not set. Server will run without DB connection.");
	}

	server.listen(PORT, () => {
		console.log(`API listening on http://localhost:${PORT}`);
		console.log(`WebSocket server ready on ws://localhost:${PORT}`);
	});
})();

export default app;


