/**
 * Serves the plain Markdown copy of a page (e.g. `/guide/v11/hooks.md`) to clients
 * that ask for it with `Accept: text/markdown`, and returns a plain 404 for missing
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

	const accept = request.headers.get('accept') || '';
	if (/\btext\/markdown\b/i.test(accept)) {
		const path = url.pathname.replace(/\/$/, '');
		const res = await fetch(new URL(`${path}.md`, url));

		if (res.ok) {
			return new Response(res.body, {
				headers: {
					'Content-Type': 'text/markdown; charset=utf-8',
					Vary: 'Accept'
				}
			});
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

export const config = {
	path: ['/guide/*', '/blog/*']
};
