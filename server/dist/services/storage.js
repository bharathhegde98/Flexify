"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.uploadBufferToS3 = uploadBufferToS3;
const client_s3_1 = require("@aws-sdk/client-s3");
const crypto_1 = require("crypto");
const s3Bucket = process.env.S3_BUCKET;
const s3Region = process.env.S3_REGION || "us-east-1";
let s3;
if (s3Bucket)
    s3 = new client_s3_1.S3Client({ region: s3Region });
async function uploadBufferToS3(buffer, mimeType) {
    if (!s3 || !s3Bucket)
        throw new Error("S3 not configured");
    const key = `uploads/${(0, crypto_1.randomUUID)()}`;
    await s3.send(new client_s3_1.PutObjectCommand({
        Bucket: s3Bucket,
        Key: key,
        Body: buffer,
        ContentType: mimeType,
    }));
    return `s3://${s3Bucket}/${key}`;
}
//# sourceMappingURL=storage.js.map