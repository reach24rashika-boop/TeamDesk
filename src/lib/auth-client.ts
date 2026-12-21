import { createAuthClient } from "better-auth/react";
import { organizationClient } from "better-auth/client/plugins";
import { accessControl, organizationRoles } from "@/lib/permissions";

export const authClient = createAuthClient({
  plugins: [organizationClient({ ac: accessControl, roles: organizationRoles })],
});
