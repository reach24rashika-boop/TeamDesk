import { betterAuth } from "better-auth";
import { APIError } from "@better-auth/core/error";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { organization } from "better-auth/plugins";
import { getServerEnv } from "./env";
import { organizationRoles, accessControl } from "./permissions";
import { prisma } from "./prisma";
import { sendEmail } from "./email";

const env = getServerEnv();
const isProduction = process.env.NODE_ENV === "production";
const demoMode = env.DEMO_MODE === "true";

export const auth = betterAuth({
  appName: "TeamDesk",
  baseURL: env.BETTER_AUTH_URL,
  secret: env.BETTER_AUTH_SECRET,
  database: prismaAdapter(prisma, { provider: "postgresql" }),
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 12,
    maxPasswordLength: 128,
    requireEmailVerification: isProduction && !demoMode,
  },
  emailVerification: {
    sendOnSignUp: isProduction && !demoMode,
    sendOnSignIn: isProduction && !demoMode,
    autoSignInAfterVerification: true,
    sendVerificationEmail: async ({ user, url }) => sendEmail({ to: user.email, subject: "Verify your TeamDesk email", text: `Verify your TeamDesk email by opening this link: ${url}` }),
  },
  session: {
    expiresIn: 60 * 60 * 24 * 7,
    updateAge: 60 * 60 * 24,
  },
  rateLimit: {
    window: 10,
    max: 100,
  },
  plugins: [
    organization({
      ac: accessControl,
      roles: organizationRoles,
      creatorRole: "owner",
      allowUserToCreateOrganization: true,
      organizationLimit: 5,
      invitationExpiresIn: 60 * 60 * 48,
      invitationLimit: 20,
      requireEmailVerificationOnInvitation: isProduction && !demoMode,
      sendInvitationEmail: async ({ id, email, organization, inviter }) => {
        const inviteUrl = new URL(`/invitations/${encodeURIComponent(id)}`, env.BETTER_AUTH_URL).toString();
        await sendEmail({ to: email, subject: `Join ${organization.name} on TeamDesk`, text: `${inviter.user.name} invited you to ${organization.name} as a TeamDesk team member. Sign in or create an account with ${email}, then open this link to accept: ${inviteUrl}` });
      },
      organizationHooks: {
        beforeCreateInvitation: async ({ invitation }) => {
          if (invitation.role.split(",").includes("owner")) throw APIError.fromStatus("FORBIDDEN", { message: "The owner role cannot be granted by invitation." });
        },
        beforeUpdateMemberRole: async ({ member, newRole }) => {
          if (member.role === "owner" || newRole.split(",").includes("owner")) throw APIError.fromStatus("FORBIDDEN", { message: "Ownership cannot be changed through member role management." });
        },
        beforeRemoveMember: async ({ member }) => {
          const assignments = await prisma.ticket.count({ where: { organizationId: member.organizationId, assigneeId: member.userId } });
          if (assignments) throw APIError.fromStatus("FORBIDDEN", { message: "Unassign tickets before removing this member." });
        },
        afterUpdateMemberRole: async ({ member, previousRole, user }) => {
          await prisma.teamActivity.create({ data: { organizationId: member.organizationId, actorId: user.id, targetUserId: member.userId, action: "role_changed", summary: `Member role changed from ${previousRole} to ${member.role}` } });
        },
        afterRemoveMember: async ({ member, user }) => {
          await prisma.teamActivity.create({ data: { organizationId: member.organizationId, actorId: user.id, targetUserId: member.userId, action: "member_removed", summary: "Team member access removed" } });
        },
        afterCreateInvitation: async ({ invitation, inviter }) => {
          await prisma.teamActivity.create({ data: { organizationId: invitation.organizationId, actorId: inviter.id, action: "invitation_created", summary: `Team invitation created for role ${invitation.role}` } });
        },
        afterAcceptInvitation: async ({ invitation, user }) => {
          await prisma.teamActivity.create({ data: { organizationId: invitation.organizationId, actorId: user.id, targetUserId: user.id, action: "invitation_accepted", summary: "Team invitation accepted" } });
        },
        afterCancelInvitation: async ({ invitation, cancelledBy }) => {
          await prisma.teamActivity.create({ data: { organizationId: invitation.organizationId, actorId: cancelledBy.id, action: "invitation_cancelled", summary: "Team invitation cancelled" } });
        },
      },
    }),
  ],
});
