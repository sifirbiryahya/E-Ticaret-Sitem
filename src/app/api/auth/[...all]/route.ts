import { toNextJsHandler } from "better-auth/next-js";
import { getAuth } from "@/lib/auth";

// Her çağrıda tembel örnek (build sırasında BETTER_AUTH_* gerekmesin).
export const dynamic = "force-dynamic";

export function GET(request: Request) {
  return toNextJsHandler(getAuth()).GET(request);
}

export function POST(request: Request) {
  return toNextJsHandler(getAuth()).POST(request);
}
