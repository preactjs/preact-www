import yaml from 'yaml';
import { getMarkdownPath } from './content.js';

export const SITE_ORIGIN = 'https://preactjs.com';

/**
 * Parse Markdown with YAML FrontMatter
 * @param {string} content - Raw markdown content with frontmatter
 * @param {string} path - File path for error reporting
 * @returns {{title: string, description: string, body: string, meta: object}}
 */
export function parseFrontmatter(content, path = '') {
	const FRONT_MATTER_REG = /^\s*---\n\s*([\s\S]*?)\s*\n---\n/i;

	const matches = content.match(FRONT_MATTER_REG);
	if (!matches) {
		throw new Error(`Missing YAML FrontMatter in ${path}`);
	}

	let meta = {};
	try {
		meta = yaml.parse('---\n' + matches[1].replace(/^/gm, '  ') + '\n');

		if (!meta.title) {
			throw new Error(`Missing title in YAML FrontMatter for ${path}`);
		}
	} catch (e) {
		e.message = `Error parsing YAML FrontMatter in ${path}:\n\n ${e.message}`;
		throw e;
	}

	const body = content.replace(FRONT_MATTER_REG, '').trim();

	return {
		title: meta.title || '',
		description: meta.description || '',
		body,
		meta
	};
}

/**
 * Process and clean code blocks for LLM consumption
 * Removes --repl comments and markers that are used for REPL functionality
 * @param {string} content - Markdown content
 * @returns {string} - Cleaned content
 */
export function cleanReplComments(content) {
	return content
		.replace(/^\/\/ --repl\n/gm, '')
		.replace(/(?<!^```\w*\n)^\/\/ --repl-(?:before|after)\n(?!```)/gm, '\n')
		.replace(/^\/\/ --repl-(?:before|after)\n/gm, '')
		.replace(/\n\n\n+/g, '\n\n')
		.trim();
}

/**
 * Replace `<tab-group>` wrappers with a bold label above each tabbed code block,
 * so the tabs don't become a run of unlabelled code blocks
 * @param {string} content - Markdown content
 * @returns {string}
 */
export function convertTabGroups(content) {
	return content.replace(
		/<tab-group tabstring="([^"]*)">\s*([\s\S]*?)\s*<\/tab-group>/g,
		(_, tabstring, inner) => {
			const labels = tabstring.split(',').map((label) => label.trim());
			let i = 0;
			return inner.replace(
				/^```[^\n]*\n[\s\S]*?^```$/gm,
				(block) => `**${labels[i++]}**\n\n${block}`
			);
		}
	);
}

/**
 * Turn root-relative links into absolute URLs, pointing at the Markdown
 * version of a page whenever one is published
 * @param {string} href - Root-relative link, e.g. `/guide/v11/hooks#useref`
 * @returns {string}
 */
function resolveSiteLink(href) {
	const [, path, suffix] = href.match(/^([^?#]*)(.*)$/);
	const pagePath = path.length > 1 ? path.replace(/\/$/, '') : path;
	const markdownPath =
		!suffix.startsWith('?') &&
		!/\.[a-z0-9]+$/i.test(pagePath) &&
		getMarkdownPath(pagePath);

	return SITE_ORIGIN + (markdownPath ? markdownPath + suffix : href);
}

/**
 * Rewrite root-relative Markdown links (inline & reference-style) outside of code blocks
 * @param {string} content - Markdown content
 * @returns {string}
 */
export function absolutizeLinks(content) {
	return content
		.split(/(^```[^\n]*\n[\s\S]*?^```$)/m)
		.map((part, i) =>
			i % 2
				? part
				: part
						.replace(
							/\]\((\/[^)\s]*)\)/g,
							(_, href) => `](${resolveSiteLink(href)})`
						)
						.replace(
							/^(\[[^\]]+\]:\s*)(\/\S*)/gm,
							(_, label, href) => label + resolveSiteLink(href)
						)
		)
		.join('');
}

/**
 * Convert a content file into plain Markdown, without FrontMatter or site-only markup
 * @param {string} content - Raw markdown content with frontmatter
 * @param {string} path - File path for error reporting
 * @returns {string}
 */
export function toPlainMarkdown(content, path) {
	const { title, body, meta } = parseFrontmatter(content, path);
	let markdown = absolutizeLinks(
		cleanReplComments(
			convertTabGroups(
				body.replace(/<toc><\/toc>/g, '').replace(/---\s*\n\s*\n\s*---/g, '---')
			)
		)
	);

	if (!markdown.startsWith('# ')) markdown = `# ${title}\n\n${markdown}`;

	const byline = [meta.authors?.join(', '), meta.date]
		.filter(Boolean)
		.join(' · ');
	if (byline) markdown = markdown.replace(/^# .*\n/, `$&\n_${byline}_\n`);

	return markdown + '\n';
}
