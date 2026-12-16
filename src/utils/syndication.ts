import { z } from "astro/zod";
import { SITE_CONFIG } from "./config.js";

const BLUESKY_HOSTNAMES = ["bsky.app", "mu.social"];
const LINKEDIN_HOSTNAMES = ["linkedin.com", "lnkd.in"];
const BLUESKY_HANDLES = new Map([["th3s4mur41.me", SITE_CONFIG.atproto.did]]);
const BLUESKY_AUTHORITY = "(did:[a-z0-9]+:[A-Za-z0-9._:%-]+|[A-Za-z0-9.-]+)";
const BLUESKY_RECORD_KEY = "([A-Za-z0-9._~:-]{1,512})";
const AT_SCHEME = /^[aA][tT]:/;
const BLUESKY_AT_URI = new RegExp(`^[aA][tT]://${BLUESKY_AUTHORITY}/app\\.bsky\\.feed\\.post/${BLUESKY_RECORD_KEY}$`);
const BLUESKY_WEB_PATH = new RegExp(`^/profile/([^/]+)/post/${BLUESKY_RECORD_KEY}/?$`);
const BLUESKY_POST_PATH = /^\/profile\/[^/]+\/post(?:\/|$)/;
// Syntax follows the AT Protocol handle and DID specifications.
const HANDLE = /^([a-zA-Z0-9]([a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?\.)+[a-zA-Z]([a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?$/;
const DID = /^did:[a-z]+:(?:[a-zA-Z0-9._:-]|%[a-fA-F0-9]{2})*(?:[a-zA-Z0-9._-]|%[a-fA-F0-9]{2})$/;

// AT URIs need separate validation: URL validators can reject DID authorities
// and may otherwise accept AT URIs for collections other than Bluesky posts.
export const syndicationUrlSchema = z.string().refine(
	(url) => {
		if (AT_SCHEME.test(url)) return getBlueskyPostUri(url) !== null;
		if (!z.string().url().safeParse(url).success) return false;
		return getSyndicationLink(url) !== null;
	},
	{ message: "Expected a URL or a valid Bluesky post AT URI" },
);

function isValidBlueskyAuthority(authority: string): boolean {
	return authority.startsWith("did:")
		? authority.length <= 2048 && DID.test(authority)
		: authority.length <= 253 && HANDLE.test(authority);
}

export function getBlueskyPostUri(url: string): string | null {
	let match: RegExpExecArray | null;
	let authority: string;
	if (AT_SCHEME.test(url)) {
		match = BLUESKY_AT_URI.exec(url);
		if (!match) return null;
		authority = match[1];
	} else {
		let parsed: URL;
		try {
			parsed = new URL(url);
		} catch {
			return null;
		}
		const hostname = parsed.hostname.replace(/^www\./, "");
		if ((parsed.protocol !== "http:" && parsed.protocol !== "https:") || !BLUESKY_HOSTNAMES.includes(hostname))
			return null;
		match = BLUESKY_WEB_PATH.exec(parsed.pathname);
		if (!match) return null;
		try {
			// Decode only the profile segment, so encoded separators cannot alter the path.
			authority = decodeURIComponent(match[1]);
		} catch {
			return null;
		}
	}

	if (!isValidBlueskyAuthority(authority) || match[2] === "." || match[2] === "..") return null;

	// Use a known DID for a stable identifier; unknown handles remain usable
	// without requiring a network lookup during the build.
	const normalizedAuthority = BLUESKY_HANDLES.get(authority.toLowerCase()) ?? authority;
	return `at://${normalizedAuthority}/app.bsky.feed.post/${match[2]}`;
}

function getBlueskyLink(url: string): { url: string; label: string } | null {
	const uri = getBlueskyPostUri(url);
	if (!uri) {
		// Preserve existing links to Bluesky pages that are not post URLs.
		return AT_SCHEME.test(url) || BLUESKY_POST_PATH.test(new URL(url).pathname) ? null : { url, label: "Bluesky" };
	}

	const match = BLUESKY_AT_URI.exec(uri);
	if (!match) return null;

	// Keep the AT URI as the common identifier, but render an HTTPS link until
	// AT protocol links are widely supported by clients.
	const authority = match[1].replaceAll("%", "%25");
	return { url: `https://bsky.app/profile/${authority}/post/${match[2]}`, label: "Bluesky" };
}

function getLinkedInLink(url: string): { url: string; label: string } {
	return { url, label: "LinkedIn" };
}

export function getSyndicationLink(url: string): { url: string; label: string } | null {
	if (AT_SCHEME.test(url)) return getBlueskyLink(url);

	let parsed: URL;
	try {
		parsed = new URL(url);
	} catch {
		return null;
	}

	// URL parsing ignores leading controls and embedded tabs/newlines; do not
	// let an AT URI with such characters bypass the stricter AT URI parser.
	if (parsed.protocol === "at:") return null;

	const hostname = parsed.hostname.replace(/^www\./, "");
	if (BLUESKY_HOSTNAMES.includes(hostname)) return getBlueskyLink(url);
	if (LINKEDIN_HOSTNAMES.includes(hostname)) return getLinkedInLink(url);
	return { url, label: hostname };
}
