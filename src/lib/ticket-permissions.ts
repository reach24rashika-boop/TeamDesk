export function canCreateTicket(role: string) {
  return role === "owner" || role === "admin" || role === "agent";
}

export function canUpdateTicket(role: string) {
  return role === "owner" || role === "admin" || role === "agent";
}

export function canCommentOnTicket(role: string) {
  return role === "owner" || role === "admin" || role === "agent";
}

export function canAssignTicket(role: string) {
  return role === "owner" || role === "admin" || role === "agent";
}

export function canResolveTicket(role: string) {
  return role === "owner" || role === "admin" || role === "agent";
}
