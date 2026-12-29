import type { UserRole } from "@prisma/client";

export const roleLabels: Record<UserRole, string> = {
  GOD: "Gud",
  MAYOR: "Borgmästare",
  VICE_MAYOR: "Vice borgmästare",
  OFFICER: "Kommunalråd",
  MEMBER: "Medborgare",
  COMMONER: "Pöbel",
};

export const roleOrder: UserRole[] = [
  "GOD",
  "MAYOR",
  "VICE_MAYOR",
  "OFFICER",
  "MEMBER",
  "COMMONER",
];

function canManageRole(actorRole: UserRole, targetRole: UserRole) {
  if (actorRole === "GOD") return targetRole !== "GOD";
  if (actorRole === "MAYOR") {
    return ["VICE_MAYOR", "OFFICER", "MEMBER", "COMMONER"].includes(targetRole);
  }
  if (actorRole === "VICE_MAYOR") {
    return ["OFFICER", "MEMBER", "COMMONER"].includes(targetRole);
  }
  return actorRole === "OFFICER" && targetRole === "COMMONER";
}

export function canAssignRole(
  actorRole: UserRole,
  currentTargetRole: UserRole,
  newTargetRole: UserRole,
) {
  if (newTargetRole === "GOD" || !canManageRole(actorRole, currentTargetRole)) {
    return false;
  }
  if (actorRole === "GOD") return true;
  if (actorRole === "MAYOR") {
    return ["VICE_MAYOR", "OFFICER", "MEMBER", "COMMONER"].includes(newTargetRole);
  }
  if (actorRole === "VICE_MAYOR") {
    return ["OFFICER", "MEMBER", "COMMONER"].includes(newTargetRole);
  }
  return (
    actorRole === "OFFICER" &&
    ["MEMBER", "COMMONER"].includes(newTargetRole)
  );
}
