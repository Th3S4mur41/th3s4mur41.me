import { describe, expect, it } from "vitest";
import { getBlueskyPostUri, getSyndicationLink, syndicationUrlSchema } from "./syndication.ts";

const blueskyLinks = [
	"https://bsky.app/profile/th3s4mur41.me/post/3moiifcssts2n",
	"https://mu.social/profile/th3s4mur41.me/post/3moiifcssts2n",
	"at://did:plc:xetli7nktzsvhl74bhl4r4yx/app.bsky.feed.post/3moiifcssts2n",
];
const postUri = "at://did:plc:xetli7nktzsvhl74bhl4r4yx/app.bsky.feed.post/3moiifcssts2n";
const postUrl = "https://bsky.app/profile/did:plc:xetli7nktzsvhl74bhl4r4yx/post/3moiifcssts2n";

describe("getBlueskyPostUri", () => {
	it.each(blueskyLinks)("converts %s to the same DID-based identifier", (url) => {
		expect(getBlueskyPostUri(url)).toBe(postUri);
	});

	it("preserves an unknown handle instead of guessing its DID", () => {
		expect(getBlueskyPostUri("https://bsky.app/profile/other.bsky.social/post/3moiifcssts2n")).toBe(
			"at://other.bsky.social/app.bsky.feed.post/3moiifcssts2n",
		);
	});

	it("ignores browser URL query parameters and fragments in the identifier", () => {
		expect(getBlueskyPostUri(`${blueskyLinks[0]}?ref=example#post`)).toBe(postUri);
	});

	it("decodes an encoded profile authority before validating and converting it", () => {
		const url = "https://bsky.app/profile/did%3Aplc%3Axetli7nktzsvhl74bhl4r4yx/post/3moiifcssts2n";
		expect(getBlueskyPostUri(url)).toBe(postUri);
		expect(getSyndicationLink(url)).toEqual({ url: postUrl, label: "Bluesky" });
		expect(syndicationUrlSchema.safeParse(url).success).toBe(true);
	});

	it("preserves percent escapes within a DID across browser URL conversion", () => {
		const uri = "at://did:web:example.com%3A443/app.bsky.feed.post/3moiifcssts2n";
		const url = "https://bsky.app/profile/did:web:example.com%253A443/post/3moiifcssts2n";
		expect(getSyndicationLink(uri)).toEqual({ url, label: "Bluesky" });
		expect(getBlueskyPostUri(url)).toBe(uri);
		expect(syndicationUrlSchema.safeParse(url).success).toBe(true);
	});

	it.each(["did%3", "did%ZZ", "did%3Aplc%3Aabc%2Fpost", "did%253Aplc%253Aabc"])(
		"rejects malformed or invalid encoded profile authorities: %s",
		(authority) => {
			const url = `https://bsky.app/profile/${authority}/post/3moiifcssts2n`;
			expect(getBlueskyPostUri(url)).toBeNull();
			expect(getSyndicationLink(url)).toBeNull();
			expect(syndicationUrlSchema.safeParse(url).success).toBe(false);
		},
	);

	it.each([".", ".."])("rejects a dot-segment authority: %s", (authority) => {
		const url = `at://${authority}/app.bsky.feed.post/3moiifcssts2n`;
		expect(getBlueskyPostUri(url)).toBeNull();
		expect(getSyndicationLink(url)).toBeNull();
		expect(syndicationUrlSchema.safeParse(url).success).toBe(false);
	});

	it.each([
		"-bad.example",
		"bad-.example",
		"bad..example",
		"example.123",
		"singlelabel",
		`${"a".repeat(64)}.example`,
		`${"a.".repeat(127)}example`,
		"did:plc:%",
		"did:plc:abc%zz",
		"did:plc:abc:",
		"did:method123:abc",
		`did:plc:${"a".repeat(2041)}`,
	])("rejects malformed authorities in AT and browser post links: %s", (authority) => {
		for (const url of [
			`at://${authority}/app.bsky.feed.post/3moiifcssts2n`,
			`https://bsky.app/profile/${authority}/post/3moiifcssts2n`,
		]) {
			expect(getBlueskyPostUri(url)).toBeNull();
			expect(getSyndicationLink(url)).toBeNull();
			expect(syndicationUrlSchema.safeParse(url).success).toBe(false);
		}
	});

	it.each(["other.bsky.social", "did:web:example.com%3A443", "did:method:value%41"])(
		"accepts a syntactically valid authority: %s",
		(authority) => {
			const url = `at://${authority}/app.bsky.feed.post/3moiifcssts2n`;
			expect(getBlueskyPostUri(url)).toBe(url);
			expect(syndicationUrlSchema.safeParse(url).success).toBe(true);
		},
	);
});

describe("getSyndicationLink", () => {
	it.each(blueskyLinks)("renders %s as a Bluesky browser link", (url) => {
		expect(getSyndicationLink(url)).toEqual({ url: postUrl, label: "Bluesky" });
	});

	it("preserves an unknown handle in the browser link", () => {
		expect(getSyndicationLink("https://mu.social/profile/other.bsky.social/post/3moiifcssts2n")).toEqual({
			url: "https://bsky.app/profile/other.bsky.social/post/3moiifcssts2n",
			label: "Bluesky",
		});
	});

	it("converts a handle-based Bluesky post AT URI", () => {
		expect(getSyndicationLink("at://th3s4mur41.me/app.bsky.feed.post/3moiifcssts2n")).toEqual({
			url: postUrl,
			label: "Bluesky",
		});
	});

	it.each(["AT", "At", "aT"])("normalizes a %s scheme without changing identifier case", (scheme) => {
		const url = `${scheme}://did:plc:xetli7nktzsvhl74bhl4r4yx/app.bsky.feed.post/3moiifcssts2n`;
		expect(getBlueskyPostUri(url)).toBe(postUri);
		expect(getSyndicationLink(url)).toEqual({ url: postUrl, label: "Bluesky" });
		expect(syndicationUrlSchema.safeParse(url).success).toBe(true);
	});

	it.each([
		"AT://other.bsky.social/app.bsky.actor.profile/self",
		"At://-bad.example/app.bsky.feed.post/3moiifcssts2n",
		"aT://DID:plc:abc/app.bsky.feed.post/3moiifcssts2n",
		"AT://other.bsky.social/APP.bsky.feed.post/3moiifcssts2n",
		"AT:other.bsky.social",
	])("rejects invalid or unsupported AT URIs regardless of scheme case: %s", (url) => {
		expect(getBlueskyPostUri(url)).toBeNull();
		expect(getSyndicationLink(url)).toBeNull();
		expect(syndicationUrlSchema.safeParse(url).success).toBe(false);
	});

	it.each([
		" at://other.bsky.social/app.bsky.actor.profile/self",
		"\tAT://other.bsky.social/app.bsky.feed.post/3moiifcssts2n",
		"\u0000at://other.bsky.social/app.bsky.actor.profile/self",
		"a\nt://other.bsky.social/app.bsky.actor.profile/self",
		"AT\t://other.bsky.social/app.bsky.actor.profile/self",
	])("rejects AT URIs with whitespace or controls that URL parsing ignores: %j", (url) => {
		expect(getBlueskyPostUri(url)).toBeNull();
		expect(getSyndicationLink(url)).toBeNull();
		expect(syndicationUrlSchema.safeParse(url).success).toBe(false);
	});

	it.each([
		"at://did:plc:abc/app.bsky.actor.profile/self",
		"at://did:plc:abc/app.bsky.feed.post/",
		"at://did:plc:abc/app.bsky.feed.post/..",
		"at://did:plc:abc/app.bsky.feed.post/key?query=1",
		"not a url",
	])("rejects unsupported or invalid links: %s", (url) => {
		expect(getSyndicationLink(url)).toBeNull();
	});

	it("preserves labels and URLs for other platforms", () => {
		expect(getSyndicationLink("https://www.linkedin.com/posts/example")).toEqual({
			url: "https://www.linkedin.com/posts/example",
			label: "LinkedIn",
		});
		expect(getSyndicationLink("https://example.com/post")).toEqual({
			url: "https://example.com/post",
			label: "example.com",
		});
	});

	it("labels a LinkedIn short link without changing its URL", () => {
		const url = "https://lnkd.in/p/eCgi8AxE";
		expect(syndicationUrlSchema.safeParse(url).success).toBe(true);
		expect(getSyndicationLink(url)).toEqual({ url, label: "LinkedIn" });
	});

	it("does not mistake a lookalike domain for LinkedIn", () => {
		const url = "https://lnkd.in.example.com/p/eCgi8AxE";
		expect(getSyndicationLink(url)).toEqual({ url, label: "lnkd.in.example.com" });
	});

	it("preserves non-post Bluesky links", () => {
		const url = "https://bsky.app/profile/th3s4mur41.me";
		expect(getSyndicationLink(url)).toEqual({ url, label: "Bluesky" });
	});
});

describe("syndicationUrlSchema", () => {
	it.each(blueskyLinks)("accepts a supported syndication link: %s", (url) => {
		expect(syndicationUrlSchema.safeParse(url).success).toBe(true);
	});

	it.each(["at://did:plc:abc/app.bsky.actor.profile/self", "at://other.bsky.social/app.bsky.actor.profile/self"])(
		"rejects unsupported AT URIs: %s",
		(url) => {
			expect(syndicationUrlSchema.safeParse(url).success).toBe(false);
		},
	);
});
