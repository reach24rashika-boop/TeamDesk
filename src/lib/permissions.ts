import { createAccessControl } from "better-auth/plugins/access";
import {
  adminAc,
  defaultStatements,
  memberAc,
  ownerAc,
} from "better-auth/plugins/organization/access";

const statement = {
  ...defaultStatements,
  customer: ["read", "create", "update", "archive"],
  ticket: ["read", "create", "update", "assign", "comment", "resolve"],
  activity: ["read"],
} as const;

export const accessControl = createAccessControl(statement);

export const ownerRole = accessControl.newRole({
  ...ownerAc.statements,
  customer: ["read", "create", "update", "archive"],
  ticket: ["read", "create", "update", "assign", "comment", "resolve"],
  activity: ["read"],
});

export const adminRole = accessControl.newRole({
  ...adminAc.statements,
  customer: ["read", "create", "update", "archive"],
  ticket: ["read", "create", "update", "assign", "comment", "resolve"],
  activity: ["read"],
});

export const agentRole = accessControl.newRole({
  ...memberAc.statements,
  customer: ["read", "create", "update"],
  ticket: ["read", "create", "update", "assign", "comment", "resolve"],
  activity: ["read"],
});

export const viewerRole = accessControl.newRole({
  ...memberAc.statements,
  customer: ["read"],
  ticket: ["read"],
  activity: ["read"],
});

export const organizationRoles = {
  owner: ownerRole,
  admin: adminRole,
  agent: agentRole,
  viewer: viewerRole,
};
