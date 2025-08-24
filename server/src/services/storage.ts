import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";
import { randomUUID } from "crypto";

const s3Bucket = process.env.S3_BUCKET;
const s3Region = process.env.S3_REGION || "us-east-1";

let s3: S3Client | undefined;
if (s3Bucket) s3 = new S3Client({ region: s3Region });

export async function uploadBufferToS3(buffer: Buffer, mimeType: string): Promise<string> {
	if (!s3 || !s3Bucket) throw new Error("S3 not configured");
	const key = `uploads/${randomUUID()}`;
	await s3.send(
		new PutObjectCommand({
			Bucket: s3Bucket,
			Key: key,
			Body: buffer,
			ContentType: mimeType,
		})
	);
	return `s3://${s3Bucket}/${key}`;
}


