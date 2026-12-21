export function canManageTeam(role: string) {
  return role === "owner" || role === "admin";
}

export function canRemoveMember(actorId: string, targetId: string, actorRole: string, targetRole: string) {
  return canManageTeam(actorRole) && actorId !== targetId && targetRole !== "owner";
}
