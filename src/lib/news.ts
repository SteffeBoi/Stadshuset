export function canManageNewsArticle(
  user: { id: string; isAdmin: boolean },
  authorUserId: string | null,
) {
  return user.isAdmin || user.id === authorUserId;
}
