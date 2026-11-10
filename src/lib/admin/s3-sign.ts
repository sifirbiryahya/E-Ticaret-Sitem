import { createHash, createHmac } from "node:crypto";

/**
 * AWS Signature V4 — SORGU DİZESİYLE ön imzalı URL (S3 uyumlu: Cloudflare R2 vb.). Yalnız `node:crypto`;
 * AWS SDK yok (karar: bağımlılık eklememek). Doğrulama: AWS belgesindeki resmî test vektörü (s3-sign.test.ts).
 * Yük her zaman `UNSIGNED-PAYLOAD` (tarayıcı doğrudan yükler).
 * NOT: ön imzalı PUT ile boyut sınırı UYGULANAMAZ; boyut/tür `tamamla` adımında sunucuda yeniden doğrulanır.
 */

export type PresignInput = {
  method: "GET" | "PUT";
  /** Port dahil `host` (ör. `acc.r2.cloudflarestorage.com`). */
  host: string;
  /** Kodlanmamış yol (`/kova/products/202611/x.webp`); her parça burada kodlanır, `/` korunur. */
  path: string;
  region: string;
  accessKeyId: string;
  secretAccessKey: string;
  expiresSeconds: number;
  now: Date;
  /** İmzaya katılan ek başlıklar (ör. `content-type`). İstemci AYNEN göndermek zorundadır. */
  signedHeaders?: Record<string, string>;
};

/** RFC 3986: encodeURIComponent'in dışında `!'()*` da kodlanır. */
function encode(value: string): string {
  return encodeURIComponent(value).replace(/[!'()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`);
}

const sha256Hex = (data: string) => createHash("sha256").update(data, "utf8").digest("hex");
const hmac = (key: Buffer | string, data: string) => createHmac("sha256", key).update(data, "utf8").digest();

function amzDates(now: Date): { amzDate: string; dateStamp: string } {
  const amzDate = now.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  return { amzDate, dateStamp: amzDate.slice(0, 8) };
}

export function presignUrl(input: PresignInput): string {
  if (!Number.isInteger(input.expiresSeconds) || input.expiresSeconds < 1 || input.expiresSeconds > 604800) {
    throw new RangeError("expiresSeconds must be between 1 and 604800");
  }
  const { amzDate, dateStamp } = amzDates(input.now);
  const scope = `${dateStamp}/${input.region}/s3/aws4_request`;

  const headers: Record<string, string> = { host: input.host };
  for (const [name, value] of Object.entries(input.signedHeaders ?? {})) {
    headers[name.toLowerCase()] = value.trim().replace(/\s+/g, " ");
  }
  const headerNames = Object.keys(headers).sort();
  const signedHeaders = headerNames.join(";");

  const query: Record<string, string> = {
    "X-Amz-Algorithm": "AWS4-HMAC-SHA256",
    "X-Amz-Credential": `${input.accessKeyId}/${scope}`,
    "X-Amz-Date": amzDate,
    "X-Amz-Expires": String(input.expiresSeconds),
    "X-Amz-SignedHeaders": signedHeaders,
  };
  const canonicalQuery = Object.keys(query)
    .sort()
    .map((key) => `${encode(key)}=${encode(query[key])}`)
    .join("&");

  const canonicalUri = input.path
    .split("/")
    .map((segment) => encode(segment))
    .join("/");
  const canonicalHeaders = headerNames.map((name) => `${name}:${headers[name]}\n`).join("");

  const canonicalRequest = [
    input.method,
    canonicalUri,
    canonicalQuery,
    canonicalHeaders,
    signedHeaders,
    "UNSIGNED-PAYLOAD",
  ].join("\n");

  const stringToSign = ["AWS4-HMAC-SHA256", amzDate, scope, sha256Hex(canonicalRequest)].join("\n");
  const kDate = hmac(`AWS4${input.secretAccessKey}`, dateStamp);
  const kRegion = hmac(kDate, input.region);
  const kService = hmac(kRegion, "s3");
  const kSigning = hmac(kService, "aws4_request");
  const signature = createHmac("sha256", kSigning).update(stringToSign, "utf8").digest("hex");

  return `https://${input.host}${canonicalUri}?${canonicalQuery}&X-Amz-Signature=${signature}`;
}
