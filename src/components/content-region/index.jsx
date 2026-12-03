import { useEffect } from 'preact/hooks';
import Markup from 'preact-markup';
import widgets from '../widgets.js';
import { TocContext } from '../table-of-contents/index.jsx';

const COMPONENTS = {
	...widgets
};

export default function ContentRegion({ content, components, ...props }) {
	components = Object.assign({}, COMPONENTS, components);

	useEffect(() => {
		// Scroll to the linked heading once the page's content has rendered, as
		// client-side navigation (and its scroll reset) skips the browser's own handling
		const id = decodeURIComponent(location.hash.slice(1));
		if (id) document.getElementById(id)?.scrollIntoView();
	}, [content]);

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
