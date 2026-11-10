import { describe, expect, it } from "vitest";
import { presignUrl } from "./s3-sign";

describe("presignUrl (AWS SigV4)", () => {
  it("AWS belgesindeki resmî test vektörüyle eşleşir", () => {
    // https://docs.aws.amazon.com/AmazonS3/latest/API/sigv4-query-string-auth.html
    const url = presignUrl({
      method: "GET",
      host: "examplebucket.s3.amazonaws.com",
      path: "/test.txt",
      region: "us-east-1",
      accessKeyId: "AKIAIOSFODNN7EXAMPLE",
      secretAccessKey: "wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY",
      expiresSeconds: 86400,
      now: new Date("2013-05-24T00:00:00Z"),
    });
    expect(url).toBe(
      "https://examplebucket.s3.amazonaws.com/test.txt" +
        "?X-Amz-Algorithm=AWS4-HMAC-SHA256" +
        "&X-Amz-Credential=AKIAIOSFODNN7EXAMPLE%2F20130524%2Fus-east-1%2Fs3%2Faws4_request" +
        "&X-Amz-Date=20130524T000000Z" +
        "&X-Amz-Expires=86400" +
        "&X-Amz-SignedHeaders=host" +
        "&X-Amz-Signature=aeeed9bbccd4d02ee5c0109b86d86835f995330da4c265957d157751f604d404",
    );
  });

  const base = {
    method: "PUT" as const,
    host: "acc.r2.cloudflarestorage.com",
    path: "/magaza/products/202611/abc.webp",
    region: "auto",
    accessKeyId: "id",
    secretAccessKey: "secret",
    expiresSeconds: 300,
    now: new Date("2026-11-10T12:00:00Z"),
  };

  it("content-type imzaya katılır ve başlıklar sıralanır", () => {
    const url = presignUrl({ ...base, signedHeaders: { "Content-Type": "image/webp" } });
    expect(url).toContain("X-Amz-SignedHeaders=content-type%3Bhost");
    expect(url).toContain("/magaza/products/202611/abc.webp?");
  });

  it("içerik türü değişince imza değişir (başka türle yükleme reddedilir)", () => {
    const sig = (type: string) =>
      new URL(presignUrl({ ...base, signedHeaders: { "content-type": type } })).searchParams.get("X-Amz-Signature");
    expect(sig("image/webp")).not.toBe(sig("image/png"));
  });

  it("aynı girdi aynı çıktıyı verir (belirlenimli)", () => {
    expect(presignUrl(base)).toBe(presignUrl(base));
  });

  it("yol parçalarını kodlar, '/' korur", () => {
    const url = presignUrl({ ...base, path: "/magaza/a b/ç.webp" });
    expect(url).toContain("/magaza/a%20b/%C3%A7.webp?");
  });

  it("geçersiz süre reddedilir", () => {
    expect(() => presignUrl({ ...base, expiresSeconds: 0 })).toThrow(RangeError);
    expect(() => presignUrl({ ...base, expiresSeconds: 604801 })).toThrow(RangeError);
  });
});
