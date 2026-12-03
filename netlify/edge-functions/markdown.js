/**
 * Serves the plain Markdown copy of a page (e.g. `/guide/v11/hooks.md`) to clients
 * that prefer it via `Accept: text/markdown`, and returns a plain 404 for missing
 * `.md` files rather than the HTML 404 page.
 *
 * @param {Request} request
 * @param {{ next: () => Promise<Response> }} context
 * @returns {Promise<Response>}
 */
export default async function markdown(request, context) {
	const url = new URL(request.url);

	if (url.pathname.endsWith('.md')) {
		const res = await context.next();
		if (res.status != 404) return res;

		return new Response('Not Found\n', {
			status: 404,
			headers: { 'Content-Type': 'text/plain; charset=utf-8' }
		});
	}

	if (prefersMarkdown(request.headers.get('accept') || '')) {
		const path = url.pathname.replace(/\/$/, '');
		const res = await fetchMarkdown(new URL(`${path}.md`, url), request);

		if (res && res.ok) {
			const headers = new Headers({
				'Content-Type': 'text/markdown; charset=utf-8',
				Vary: 'Accept'
			});
			for (const name of ['cache-control', 'etag', 'last-modified']) {
				const value = res.headers.get(name);
				if (value) headers.set(name, value);
			}
			return new Response(res.body, { headers });
		}
	}

	const res = await context.next();
	const headers = new Headers(res.headers);
	headers.append('Vary', 'Accept');
	return new Response(res.body, {
		status: res.status,
		statusText: res.statusText,
		headers
	});
}

/**
 * Whether `text/markdown` is acceptable and preferred at least as much as `text/html`
 *
 * @param {string} accept - The request's `Accept` header
 * @returns {boolean}
 */
export function prefersMarkdown(accept) {
	let markdown = 0;
	let html = 0;

	for (const part of accept.toLowerCase().split(',')) {
		const [type, ...params] = part.split(';').map((s) => s.trim());
		const qParam = params.find((p) => p.startsWith('q='));
		const q = qParam ? Number(qParam.slice(2)) || 0 : 1;

		if (type == 'text/markdown') markdown = Math.max(markdown, q);
		else if (type == 'text/html') html = Math.max(html, q);
	}

	return markdown > 0 && markdown >= html;
}

/**
 * Fetch the Markdown copy of a page, forwarding credentials for protected deploys
 *
 * @param {URL} url
 * @param {Request} request
 * @returns {Promise<Response | undefined>}
 */
async function fetchMarkdown(url, request) {
	const headers = new Headers();
	for (const name of ['authorization', 'cookie']) {
		const value = request.headers.get(name);
		if (value) headers.set(name, value);
	}

	try {
		return await fetch(url, { headers });
	} catch {
		// Fall back to serving the HTML page
	}
}

export const config = {
	path: ['/guide/*', '/blog/*']
};
