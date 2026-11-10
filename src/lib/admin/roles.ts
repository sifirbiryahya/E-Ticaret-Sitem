/** Rol kontrolü tek yerde (saf, testli). `User.role` düz string: "CUSTOMER" | "ADMIN". */
export function isAdminRole(role: unknown): boolean {
  return role === "ADMIN";
}
