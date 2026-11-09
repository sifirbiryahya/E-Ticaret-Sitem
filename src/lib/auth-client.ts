import { createAuthClient } from "better-auth/react";
import { inferAdditionalFields } from "better-auth/client/plugins";
import type { Auth } from "@/lib/auth";

/** İstemci (aynı origin). `import type` → sunucu kodu pakete girmez. */
export const authClient = createAuthClient({
  plugins: [inferAdditionalFields<Auth>()],
});
