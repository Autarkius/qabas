import { Router, type Response } from "express";
import authMiddleWare from "../middlewares/authMiddleware.js";
import { type AuthRequest } from "../types/auth.js";
import {
  createUploadSignature,
  getCloudinaryCredentials,
} from "../lib/cloudinary.js";

const router = Router();

/**
 * المجلدات المسموح بها فقط. لا نسمح للعميل باختيار أي مسار آخر
 * حتى لا يستطيع أحد الكتابة خارج مجلدات المنصة في Cloudinary.
 */
const ALLOWED_FOLDERS = new Set([
  "qabas/profile-pictures",
  "qabas/post-covers",
  "qabas/post-images",
]);

router.post(
  "/signature",
  authMiddleWare,
  async (req: AuthRequest, res: Response): Promise<any> => {
    try {
      const folder =
        typeof req.body?.folder === "string" ? req.body.folder.trim() : "";

      if (!ALLOWED_FOLDERS.has(folder)) {
        return res.status(400).json({ error: "مجلد رفع الصور غير صالح" });
      }

      const { cloudName, apiKey } = getCloudinaryCredentials();
      const timestamp = Math.floor(Date.now() / 1000);

      // نفس المعاملات يجب أن تُرسل مع الملف عند الرفع إلى Cloudinary.
      const signature = createUploadSignature({ folder, timestamp });

      return res.status(200).json({
        cloudName,
        apiKey,
        timestamp,
        signature,
        folder,
      });
    } catch (error) {
      console.error("Cloudinary signature error:", error);
      return res.status(503).json({
        error:
          "خدمة رفع الصور غير مهيأة حالياً. تأكد من إعداد Cloudinary على السيرفر.",
      });
    }
  },
);

export default router;
