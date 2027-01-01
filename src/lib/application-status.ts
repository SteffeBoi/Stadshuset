import type { ApplicationStatus } from "@prisma/client";

export const applicationStatusLabels: Record<ApplicationStatus, string> = {
  SUBMITTED: "Inskickad",
  NEEDS_INFO: "Mer info behövs",
  APPROVED: "Beviljad",
  REJECTED: "Nekad",
};
