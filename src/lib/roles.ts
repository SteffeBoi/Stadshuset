import type { UserRole } from "@prisma/client";

export const roleLabels: Record<UserRole, string> = {
  CHAIRPERSON: "Ordförande",
  VICE_CHAIRPERSON: "Vice Ordförande",
  COUNCIL_MEMBER: "Ledamot",
  ALTERNATE: "Suppleant",
  EMPLOYEE: "Kommunalt anställd",
  CITIZEN: "Medborgare",
};

export const roleOrder: UserRole[] = [
  "CHAIRPERSON",
  "VICE_CHAIRPERSON",
  "COUNCIL_MEMBER",
  "ALTERNATE",
  "EMPLOYEE",
  "CITIZEN",
];

export function canActAsChairperson(role: UserRole, isAdmin: boolean) {
  return isAdmin || role === "CHAIRPERSON";
}

export function canPublishNews(role: UserRole, isAdmin: boolean) {
  return isAdmin || ["CHAIRPERSON", "VICE_CHAIRPERSON"].includes(role);
}

export function canModerateComments(role: UserRole, isAdmin: boolean) {
  return isAdmin || ["CHAIRPERSON", "VICE_CHAIRPERSON"].includes(role);
}

export function canViewStaffDirectory(role: UserRole, isAdmin: boolean) {
  return (
    isAdmin ||
    ["CHAIRPERSON", "VICE_CHAIRPERSON", "COUNCIL_MEMBER"].includes(role)
  );
}

export function canReviewApplications(role: UserRole, isAdmin: boolean) {
  return (
    isAdmin ||
    ["CHAIRPERSON", "VICE_CHAIRPERSON", "COUNCIL_MEMBER"].includes(role)
  );
}

export function canAssignRole(
  actorRole: UserRole,
  actorIsAdmin: boolean,
  currentTargetRole: UserRole,
  targetIsAdmin: boolean,
  newTargetRole: UserRole,
) {
  if (actorIsAdmin) return true;
  if (targetIsAdmin) return false;
  if (!["CHAIRPERSON", "VICE_CHAIRPERSON", "COUNCIL_MEMBER"].includes(actorRole)) {
    return false;
  }

  const actorRank = roleOrder.indexOf(actorRole);
  const currentTargetRank = roleOrder.indexOf(currentTargetRole);
  const newTargetRank = roleOrder.indexOf(newTargetRole);
  return actorRank < currentTargetRank && actorRank < newTargetRank;
}
