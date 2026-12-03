import { useEffect, useRef } from 'preact/hooks';
import { useLocation } from 'preact-iso';
import Markup from 'preact-markup';
import widgets from '../widgets.js';
import { TocContext } from '../table-of-contents/index.jsx';

const COMPONENTS = {
	...widgets
};

export default function ContentRegion({ content, components, ...props }) {
	components = Object.assign({}, COMPONENTS, components);

	const { url } = useLocation();
	const scrolledFor = useRef('');

	useEffect(() => {
		// Scroll to the linked heading once the page's content has rendered, as
		// client-side navigation (and its scroll reset) skips the browser's own handling.
		// Only do so once per URL, so content changes without navigation (e.g. switching
		// language) don't yank the reader back to the heading.
		const target = location.pathname + location.search + location.hash;
		if (!content || scrolledFor.current == target) return;

		let id = location.hash.slice(1);
		try {
			id = decodeURIComponent(id);
		} catch {}
		const heading = id && document.getElementById(id);
		// The content for this URL may not have rendered yet, so try again once it has
		if (id && !heading) return;

		scrolledFor.current = target;
		if (heading) heading.scrollIntoView();
	}, [content, url]);

	return (
		<content-region name={props.current} can-edit={props.canEdit}>
			{content && (
				<TocContext.Provider value={{ toc: props.toc }}>
					<Markup
						markup={content}
						type="html"
						trim={false}
						components={components}
					/>
				</TocContext.Provider>
			)}
		</content-region>
	);
}
