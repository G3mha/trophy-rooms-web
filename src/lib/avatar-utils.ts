/**
 * Avatar utility functions for generating user initials and display names.
 *
 * Public feeds only carry a user's name and id - never their email - so the id
 * is the fallback seed for unnamed players. It is stable, so a user keeps the
 * same initials across renders.
 */

/**
 * Generate initials from a user's name, falling back to their id.
 *
 * The fallback reads the END of the id: ids share a common prefix, so leading
 * characters would give every unnamed player the same initials.
 *
 * @example
 * getInitials("John Doe", "clx1a2b3c4d5") // "JD"
 * getInitials(null, "clx1a2b3c4d5") // "D5"
 */
export function getInitials(
  name: string | null | undefined,
  userId: string
): string {
  if (name) {
    const parts = name.trim().split(" ");
    if (parts.length >= 2) {
      return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    }
    return name.slice(0, 2).toUpperCase();
  }
  return userId.slice(-2).toUpperCase();
}

/**
 * The label to show for a user in a public list.
 *
 * Players who have not set a name get a short handle derived from their id
 * rather than anything derived from their email address.
 *
 * @example
 * getDisplayName("John Doe", "clx1a2b3c4d5") // "John Doe"
 * getDisplayName(null, "clx1a2b3c4d5") // "Player 4D5"
 */
export function getDisplayName(
  name: string | null | undefined,
  userId: string
): string {
  return name?.trim() || `Player ${userId.slice(-3).toUpperCase()}`;
}
