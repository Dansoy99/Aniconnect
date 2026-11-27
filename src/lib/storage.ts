import "server-only";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { GetObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";

function configured() { return !!(process.env.S3_ENDPOINT && process.env.S3_BUCKET && process.env.S3_ACCESS_KEY_ID && process.env.S3_SECRET_ACCESS_KEY); }
function client() { return new S3Client({ endpoint: process.env.S3_ENDPOINT, region: process.env.S3_REGION || "ap-southeast-1", credentials: { accessKeyId: process.env.S3_ACCESS_KEY_ID!, secretAccessKey: process.env.S3_SECRET_ACCESS_KEY! }, forcePathStyle: true }); }
export async function putPrivateDocument(key: string, bytes: Buffer, contentType: string) {
  if (configured()) { await client().send(new PutObjectCommand({ Bucket: process.env.S3_BUCKET, Key: key, Body: bytes, ContentType: contentType, ServerSideEncryption: "AES256" })); return "s3" as const; }
  if (process.env.NODE_ENV === "production" && process.env.REQUIRE_S3 === "true") throw new Error("Durable private storage is not configured.");
  const destination = path.join(process.cwd(), ".data", key); await mkdir(path.dirname(destination), { recursive: true }); await writeFile(destination, bytes, { mode: 0o600 }); return "local_development" as const;
}
export async function getPrivateDocument(key: string) {
  if (!/^[0-9a-f-]+\/[0-9a-f-]+\.(jpg|png|pdf)$/i.test(key)) throw new Error("Invalid storage key");
  if (configured()) { const result = await client().send(new GetObjectCommand({ Bucket: process.env.S3_BUCKET, Key: key })); return Buffer.from(await result.Body!.transformToByteArray()); }
  return readFile(path.join(process.cwd(), ".data", key));
}
