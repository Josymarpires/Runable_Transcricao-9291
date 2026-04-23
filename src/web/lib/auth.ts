import { createAuthClient } from "better-auth/react";
import { twoFactorClient } from "better-auth/client/plugins";
import { phoneNumberClient } from "better-auth/client/plugins";

export const authClient = createAuthClient({
  basePath: "/api/auth",
  plugins: [twoFactorClient(), phoneNumberClient()],
});

export const { useSession, signIn, signOut, signUp } = authClient;
