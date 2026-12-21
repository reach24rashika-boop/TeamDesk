export function canCreateCustomer(role: string) {
  return role === "owner" || role === "admin" || role === "agent";
}

export function canArchiveCustomer(role: string) {
  return role === "owner" || role === "admin";
}
