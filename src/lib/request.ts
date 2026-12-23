import { isIP } from "node:net";

type HeaderMap =
	| Headers
	| Record<string, string | string[] | undefined>
	| null
	| undefined;

/**
 * Returns a normalized header value as string, regardless of whether the source
 * is a native Headers instance or a plain object.
 */
export function getHeaderValue(headers: HeaderMap, name: string): string | null {
	if (!headers) return null;

	if (headers instanceof Headers) {
		const value = headers.get(name);
		return value?.trim() || null;
	}

	const target = name.toLowerCase();

	for (const [key, rawValue] of Object.entries(headers)) {
		if (key.toLowerCase() !== target) continue;

		if (Array.isArray(rawValue)) {
			const joined = rawValue.join(",").trim();
			return joined || null;
		}

		const value = (rawValue ?? "").trim();
		return value || null;
	}

	return null;
}

/**
 * Normalizes and validates a single IP address candidate. Rejects placeholder
 * values, hostnames, and malformed strings so spoofed headers cannot poison
 * rate-limit buckets.
 */
export function normalizeIpAddress(value: string | null | undefined): string | null {
	if (!value) return null;

	let candidate = value.trim();
	if (!candidate) return null;

	// Strip quotes sometimes added by proxies.
	if (
		(candidate.startsWith('"') && candidate.endsWith('"')) ||
		(candidate.startsWith("'") && candidate.endsWith("'"))
	) {
		candidate = candidate.slice(1, -1).trim();
	}

	const lowered = candidate.toLowerCase();
	if (
		lowered === "unknown" ||
		lowered === "null" ||
		lowered === "-" ||
		lowered === "undefined"
	) {
		return null;
	}

	// IPv6 in brackets, optionally with a port: [2001:db8::1]:1234
	if (candidate.startsWith("[")) {
		const closingBracket = candidate.indexOf("]");
		if (closingBracket === -1) return null;
		const address = candidate.slice(1, closingBracket);
		const remainder = candidate.slice(closingBracket + 1);
		if (remainder && !/^:\d{1,5}$/.test(remainder)) return null;
		return normalizeIpAddress(address);
	}

	// IPv4 with port: 192.0.2.1:1234
	const ipv4WithPort = candidate.match(/^([^:]+):(\d{1,5})$/);
	if (ipv4WithPort) {
		const [, address, port] = ipv4WithPort;
		if (Number(port) <= 65535 && isIP(address) === 4) {
			return address;
		}
		return null;
	}

	// IPv6 zone identifiers are not useful for rate limiting.
	const withoutZone = candidate.includes("%") ? candidate.split("%")[0] : candidate;

	// Normalize IPv4-mapped IPv6 addresses.
	const mappedMatch = withoutZone.match(/^::ffff:(\d{1,3}(?:\.\d{1,3}){3})$/i);
	if (mappedMatch && isIP(mappedMatch[1]) === 4) {
		return mappedMatch[1];
	}

	const version = isIP(withoutZone);
	if (version === 0) return null;

	return withoutZone.toLowerCase();
}

function getFirstValidAddress(value: string | null): string | null {
	if (!value) return null;

	for (const part of value.split(",")) {
		const normalized = normalizeIpAddress(part);
		if (normalized) return normalized;
	}

	return null;
}

function getLastValidAddress(value: string | null): string | null {
	if (!value) return null;

	const parts = value.split(",");
	for (let index = parts.length - 1; index >= 0; index -= 1) {
		const normalized = normalizeIpAddress(parts[index]);
		if (normalized) return normalized;
	}

	return null;
}

/**
 * Best-effort client IP extraction for rate limiting.
 *
 * Platform-provided headers are preferred. X-Forwarded-For is attacker
 * controllable on the left, so only the right-most valid address (the hop
 * appended by the nearest trusted proxy) is used as a fallback.
 */
export function getClientIpFromHeaders(headers: HeaderMap): string {
	const cloudflareIp = getFirstValidAddress(
		getHeaderValue(headers, "cf-connecting-ip")
	);
	if (cloudflareIp) return cloudflareIp;

	const trueClientIp = getFirstValidAddress(
		getHeaderValue(headers, "true-client-ip")
	);
	if (trueClientIp) return trueClientIp;

	const realIp = getFirstValidAddress(getHeaderValue(headers, "x-real-ip"));
	if (realIp) return realIp;

	const forwardedFor = getLastValidAddress(
		getHeaderValue(headers, "x-forwarded-for")
	);
	if (forwardedFor) return forwardedFor;

	return "unknown";
}
