import type { NextResponse } from "next/server";

const SESSION_COOKIE_NAMES = [
	"next-auth.session-token",
	"__Secure-next-auth.session-token",
	"__Host-next-auth.session-token",
] as const;

function requiresSecureAttribute(name: string): boolean {
	return name.startsWith("__Secure-") || name.startsWith("__Host-");
}

export function clearAuthSessionCookies(response: NextResponse): void {
	for (const name of SESSION_COOKIE_NAMES) {
		response.cookies.set({
			name,
			value: "",
			httpOnly: true,
			sameSite: "lax",
			path: "/",
			secure: requiresSecureAttribute(name),
			maxAge: 0,
			expires: new Date(0),
		});
	}
}
