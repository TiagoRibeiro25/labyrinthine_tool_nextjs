/**
 * Escapes SQL LIKE/ILIKE wildcard characters so user input matches literally.
 * Uses the default PostgreSQL escape character (`\`).
 */
export function escapeLikePattern(value: string): string {
	return value.replace(/[\\%_]/g, "\\$&");
}

export function buildContainsPattern(value: string): string {
	return `%${escapeLikePattern(value)}%`;
}
