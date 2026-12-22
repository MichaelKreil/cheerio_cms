import { type DefaultTreeAdapterTypes, defaultTreeAdapter, parse, parseFragment, serialize } from 'parse5';

type Document = DefaultTreeAdapterTypes.Document;
type DocumentFragment = DefaultTreeAdapterTypes.DocumentFragment;
type Element = DefaultTreeAdapterTypes.Element;
type ParentNode = DefaultTreeAdapterTypes.ParentNode;

export interface MenuEntry {
	title: string;
	url: string;
}

/** Yields all elements below `parent` in document order, including the content of `<template>`. */
function* walk(parent: ParentNode): Generator<Element> {
	for (const node of parent.childNodes) {
		if (!defaultTreeAdapter.isElementNode(node)) continue;
		yield node;
		yield* walk(node);
		if ('content' in node) yield* walk(node.content);
	}
}

function getAttribute(element: Element, name: string): string | undefined {
	return element.attrs.find((attr) => attr.name === name)?.value;
}

function setAttribute(element: Element, name: string, value: string): void {
	const attribute = element.attrs.find((attr) => attr.name === name);
	if (attribute) attribute.value = value;
	else element.attrs.push({ name, value });
}

function getClasses(element: Element): string[] {
	return (getAttribute(element, 'class') ?? '').split(/\s+/).filter(Boolean);
}

function empty(element: Element): void {
	[...element.childNodes].forEach((node) => defaultTreeAdapter.detachNode(node));
}

function append(element: Element, fragment: DocumentFragment): void {
	[...fragment.childNodes].forEach((node) => {
		defaultTreeAdapter.detachNode(node);
		defaultTreeAdapter.appendChild(element, node);
	});
}

function isMeta(element: Element, attribute: 'name' | 'property', value: string): boolean {
	return element.tagName === 'meta' && getAttribute(element, attribute) === value;
}

function isSocialImage(element: Element): boolean {
	return (
		isMeta(element, 'property', 'og:image') ||
		isMeta(element, 'name', 'twitter:image') ||
		isMeta(element, 'name', 'image')
	);
}

function isMetadata(element: Element): boolean {
	switch (element.tagName) {
		case 'title':
			return element.namespaceURI === 'http://www.w3.org/1999/xhtml';
		case 'link':
			return getAttribute(element, 'rel')?.toLowerCase() === 'canonical';
		case 'meta':
			return (
				isMeta(element, 'name', 'description') ||
				isMeta(element, 'name', 'image') ||
				(getAttribute(element, 'property') ?? '').startsWith('og:') ||
				(getAttribute(element, 'name') ?? '').startsWith('twitter:')
			);
		default:
			return false;
	}
}

export class Page {
	private readonly document: Document;

	constructor(template: string) {
		if (typeof template !== 'string') throw new TypeError('template must be a string');
		this.document = parse(template);
	}

	static async fromURL(url: string): Promise<Page> {
		if (typeof url !== 'string') throw new TypeError('url must be a string');
		const content = await fetch(url).then((r) => r.text());
		return new Page(content);
	}

	public clone(): Page {
		return new Page(this.render());
	}

	public setMenu(entries: MenuEntry[], selectedMenuItem: string, githubRepoLink: string): Page {
		const items = entries.map((entry) => {
			const className = entry.title === selectedMenuItem ? ' class="selected"' : '';
			return `<li${className}><a href="${entry.url}">${entry.title}</a></li>`;
		});
		items.push(`<li class="github-icon"><a href="${githubRepoLink}"></a></li>`);

		const lists = this.findAll('nav').flatMap((nav) => [...walk(nav)].filter((element) => element.tagName === 'ul'));
		new Set(lists).forEach((list) => {
			empty(list);
			items.forEach((item) => append(list, parseFragment(item)));
		});
		return this;
	}

	public setTitle(title: string, description: string): Page {
		if (typeof title !== 'string') throw new TypeError('title must be a string');
		if (typeof description !== 'string') throw new TypeError('description must be a string');

		this.findAll('title').forEach((element) => {
			empty(element);
			defaultTreeAdapter.insertText(element, title);
		});
		this.setMeta('property', 'og:title', title);
		this.setMeta('name', 'twitter:title', title);

		this.setMeta('name', 'description', description);
		this.setMeta('property', 'og:description', description);
		this.setMeta('name', 'twitter:description', description);

		return this;
	}

	/**
	 * Sets the URL of the social image.
	 * @param alt - Description of the image. If omitted, the description in the template is kept.
	 */
	public setSocialImage(url: string, alt?: string): Page {
		if (typeof url !== 'string') throw new TypeError('url must be a string');
		if (alt !== undefined && typeof alt !== 'string') throw new TypeError('alt must be a string');

		this.elements()
			.filter(isSocialImage)
			.forEach((element) => setAttribute(element, 'content', url));

		if (alt !== undefined) {
			this.setMeta('property', 'og:image:alt', alt);
			this.setMeta('name', 'twitter:image:alt', alt);
		}
		return this;
	}

	/**
	 * Removes the title, description, canonical link and all social meta tags,
	 * e.g. if another tool adds them for each page.
	 */
	public removeMetadata(): Page {
		this.elements()
			.filter(isMetadata)
			.forEach((element) => defaultTreeAdapter.detachNode(element));
		return this;
	}

	public setContent(content: string): Page {
		if (typeof content !== 'string') throw new TypeError('content must be a string');
		this.findAll('main').forEach((element) => {
			empty(element);
			append(element, parseFragment(element, content, {}));
		});
		return this;
	}

	/** Adds a class to `<main>`. */
	public addMainClass(className: string): Page {
		if (typeof className !== 'string') throw new TypeError('className must be a string');
		this.findAll('main').forEach((element) => {
			const classes = getClasses(element);
			if (!classes.includes(className)) setAttribute(element, 'class', [...classes, className].join(' '));
		});
		return this;
	}

	/** Removes a class from `<main>`. */
	public removeMainClass(className: string): Page {
		if (typeof className !== 'string') throw new TypeError('className must be a string');
		this.findAll('main').forEach((element) => {
			const classes = getClasses(element);
			if (!classes.includes(className)) return;
			setAttribute(element, 'class', classes.filter((name) => name !== className).join(' '));
		});
		return this;
	}

	public addHead(head: string): Page {
		if (typeof head !== 'string') throw new TypeError('head must be a string');
		this.findAll('head').forEach((element) => append(element, parseFragment(head)));
		return this;
	}

	/** Adds a GitHub link to the footer and removes the previous one. */
	public setGithubLink(url: string): Page {
		if (typeof url !== 'string') throw new TypeError('url must be a string');
		this.findGithubLinks().forEach((element) => defaultTreeAdapter.detachNode(element));
		const html = `<div id="github-link"><a target="_blank" href="${url}">Improve this page on GitHub</a></div>`;
		this.findAll('footer').forEach((element) => append(element, parseFragment(html)));
		return this;
	}

	/** Changes only the URL of an existing GitHub link and keeps its text and other attributes. */
	public updateGithubLink(url: string): Page {
		if (typeof url !== 'string') throw new TypeError('url must be a string');
		this.findGithubLinks()
			.flatMap((element) => [...walk(element)])
			.filter((element) => element.tagName === 'a')
			.forEach((element) => setAttribute(element, 'href', url));
		return this;
	}

	/** Makes relative URLs absolute. Links to a `#fragment` of the same page are not changed. */
	public setBaseUrl(baseUrl: string): Page {
		if (typeof baseUrl !== 'string') throw new TypeError('baseUrl must be a string');

		this.elements().forEach((element) => {
			element.attrs.forEach((attr) => {
				// The name of `xlink:href` is also `href`, because parse5 stores the prefix separately
				const isUrl =
					attr.name === 'href' || attr.name === 'src' || (attr.name === 'content' && isSocialImage(element));
				if (!isUrl || !attr.value) return;
				if (attr.value.startsWith('http') || attr.value.startsWith('#')) return;
				attr.value = new URL(attr.value, baseUrl).href;
			});
		});

		return this;
	}

	public render(): string {
		this.elements().forEach((element) => {
			element.attrs = element.attrs.filter(({ name, value }) => value || (name !== 'class' && name !== 'style'));
		});
		return serialize(this.document);
	}

	private elements(): Element[] {
		return [...walk(this.document)];
	}

	private findAll(tagName: string): Element[] {
		return this.elements().filter((element) => element.tagName === tagName);
	}

	private findGithubLinks(): Element[] {
		return this.elements().filter((element) => getAttribute(element, 'id') === 'github-link');
	}

	private setMeta(attribute: 'name' | 'property', value: string, content: string): void {
		this.elements()
			.filter((element) => isMeta(element, attribute, value))
			.forEach((element) => setAttribute(element, 'content', content));
	}
}
