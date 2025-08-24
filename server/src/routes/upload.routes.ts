import { Router } from "express";
import multer from "multer";
import { verifyJwt, requireRole } from "../middleware/auth";
import { uploadBufferToS3 } from "../services/storage";
import { ProviderModel } from "../models/Provider";

const router = Router();
const upload = multer();

// Provider: upload ID document (image/pdf) for verification
router.post(
	"/id",
	verifyJwt,
	requireRole("provider"),
	upload.single("file"),
	async (req, res) => {
		if (!req.file) return res.status(400).json({ error: "Missing file" });
		try {
			const url = await uploadBufferToS3(req.file.buffer, req.file.mimetype);
			const doc = await ProviderModel.findOneAndUpdate(
				{ userId: req.user!.userId },
				{ idDocumentUrl: url },
				{ new: true }
			);
			return res.json({ url, provider: doc });
		} catch (e: any) {
			return res.status(500).json({ error: e.message || "Upload failed" });
		}
	}
);

export default router;


