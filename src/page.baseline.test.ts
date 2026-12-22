/**
 * Records the exact output of `Page`, so that a change of the HTML library (see issue #11)
 * can be checked for side effects. Some snapshots capture quirks, not desired behaviour.
 *
 * Do not update the snapshots blindly with `vitest -u`: review every difference.
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { Page } from './page.js';
import template from './template.js';

const testDir = new URL('../test/', import.meta.url);
const readFixture = (name: string) => readFileSync(new URL(`fixtures/${name}.html`, testDir), 'utf8');
const snapshotPath = (name: string) => fileURLToPath(new URL(`snapshots/${name}.html`, testDir));

const MENU = [
	{ title: 'Home', url: '/' },
	{ title: 'Docs', url: '/docs/' },
];

/** Page with the given body and an empty head */
const withBody = (body: string) => new Page(`<html><head></head><body>${body}</body></html>`);

/** Page with the given head and an empty body */
const withHead = (head: string) => new Page(`<html><head>${head}</head><body></body></html>`);

describe('complete pages', () => {
	const pages: [string, string][] = [
		['template', template],
		...['index', 'tools', 'showcases', 'playground'].map((name): [string, string] => [name, readFixture(name)]),
	];

	describe.each(pages)('%s', (name, source) => {
		it('renders without changes', async () => {
			await expect(new Page(source).render()).toMatchFileSnapshot(snapshotPath(`${name}.render`));
		});

		it('renders after calling every method', async () => {
			const html = new Page(source)
				.setBaseUrl('https://example.org/base/')
				.setMenu(MENU, 'Docs', 'https://github.com/example-org/')
				.setTitle('New Title', 'New description')
				.setSocialImage('https://example.org/social.png')
				.setContent('<h1>Hello</h1>\n<p>World</p>')
				.setGithubLink('https://github.com/example-org/repo')
				.addHead('<link rel="stylesheet" href="extra.css">')
				.render();
			await expect(html).toMatchFileSnapshot(snapshotPath(`${name}.all-methods`));
		});

		it('is stable when parsed and rendered again', () => {
			const html = new Page(source).render();
			expect(new Page(html).render()).toBe(html);
		});
	});
});

describe('special characters', () => {
	const special = `a & b &amp; c < d > e " f ' g ü \u00a0 h`;

	it('setTitle', () => {
		const page = withHead('<title>x</title><meta name="description" content="x">');
		expect(page.setTitle(special, special).render()).toMatchInlineSnapshot(
			`"<html><head><title>a &amp; b &amp;amp; c &lt; d &gt; e " f ' g ü &nbsp; h</title><meta name="description" content="a &amp; b &amp;amp; c < d > e &quot; f ' g ü &nbsp; h"></head><body></body></html>"`,
		);
	});

	it('setTitle does not insert HTML', () => {
		const page = withHead('<title>x</title>');
		expect(page.setTitle('</title><b>bold</b>', '').render()).toMatchInlineSnapshot(
			`"<html><head><title>&lt;/title&gt;&lt;b&gt;bold&lt;/b&gt;</title></head><body></body></html>"`,
		);
	});

	it('setSocialImage', () => {
		const page = withHead('<meta property="og:image" content="x">');
		expect(page.setSocialImage('/a.png?b=1&c="2"&copy=3').render()).toMatchInlineSnapshot(
			`"<html><head><meta property="og:image" content="/a.png?b=1&amp;c=&quot;2&quot;&amp;copy=3"></head><body></body></html>"`,
		);
	});

	it('setMenu inserts titles and URLs as raw HTML', () => {
		const page = withBody('<nav><ul></ul></nav>');
		const menu = [
			{ title: 'A & B &amp; C', url: '/?a=1&b=2' },
			{ title: '<b>bold</b>', url: '/x" id="y' },
		];
		expect(page.setMenu(menu, 'A & B &amp; C', '/?a=1&b=2').render()).toMatchInlineSnapshot(
			`"<html><head></head><body><nav><ul><li class="selected"><a href="/?a=1&amp;b=2">A &amp; B &amp; C</a></li><li><a href="/x" id="y"><b>bold</b></a></li><li class="github-icon"><a href="/?a=1&amp;b=2"></a></li></ul></nav></body></html>"`,
		);
	});

	it('setGithubLink', () => {
		const page = withBody('<footer></footer>');
		expect(page.setGithubLink('/?a=1&b=2&copy=3').render()).toMatchInlineSnapshot(
			`"<html><head></head><body><footer><div id="github-link"><a target="_blank" href="/?a=1&amp;b=2&amp;copy=3">Improve this page on GitHub</a></div></footer></body></html>"`,
		);
	});

	it('setContent', () => {
		const page = withBody('<main></main>');
		const content = `a & b &amp; &lt;i&gt; &copy; &nbsp;| " ' <a title='"&lt;x&gt; & y'>ü</a>`;
		expect(page.setContent(content).render()).toMatchInlineSnapshot(
			`"<html><head></head><body><main>a &amp; b &amp; &lt;i&gt; © &nbsp;| " ' <a title="&quot;<x> &amp; y">ü</a></main></body></html>"`,
		);
	});
});

describe('render', () => {
	it('removes empty class and style attributes only', () => {
		const page = withBody('<p class="">1</p><p style="">2</p><p class style id="">3</p><p class=" ">4</p>');
		expect(page.render()).toMatchInlineSnapshot(
			`"<html><head></head><body><p>1</p><p>2</p><p id="">3</p><p class=" ">4</p></body></html>"`,
		);
	});

	it.each([
		['empty string', ''],
		['text only', 'text'],
		['no doctype', '<html><body>text</body></html>'],
		['legacy doctype', '<!DOCTYPE html PUBLIC "-//W3C//DTD XHTML 1.0 Strict//EN" "http://www.w3.org/x.dtd"><p>text'],
		['comments around html', '<!-- a --><!DOCTYPE html><!-- b --><html></html><!-- c -->'],
		['unclosed and misnested tags', '<ul><li>1<li>2</ul><p><b>a<i>b</b>c</i>'],
	])('source: %s', (_, source) => {
		expect(new Page(source).render()).toMatchSnapshot();
	});
});

describe('setBaseUrl', () => {
	// `#fragment` is meant to change: issue #11 will leave these links alone
	it.each([
		'#fragment',
		'',
		'?query=1',
		'../up',
		'//host.org/path',
		'http://host.org/path',
		'httpfoo',
		'mailto:a@example.org',
		'data:text/plain,a',
		'javascript:void(0)',
		' spaced ',
		'ü ö',
		'/?a=1&b=2',
	])('resolves "%s"', (url) => {
		const page = withBody(`<a href="${url}"></a>`);
		const href = /<a href="([^"]*)">/.exec(page.setBaseUrl('https://example.org/base/').render())?.[1];
		expect(href).toMatchSnapshot();
	});

	it('updates every kind of element', () => {
		const page = new Page(
			[
				'<html><head><link href="a"><script src="b"></script><meta name="other" content="c"></head><body>',
				'<img src="d" srcset="e 2x"><svg><use xlink:href="g"></use></svg>',
				'<noscript><img src="h"></noscript><template><img src="i"></template><form action="j"></form>',
				'</body></html>',
			].join(''),
		);
		expect(page.setBaseUrl('https://example.org/base/').render()).toMatchInlineSnapshot(
			`"<html><head><link href="https://example.org/base/a"><script src="https://example.org/base/b"></script><meta name="other" content="c"></head><body><img src="https://example.org/base/d" srcset="e 2x"><svg><use xlink:href="https://example.org/base/g"></use></svg><noscript><img src="h"></noscript><template><img src="https://example.org/base/i"></template><form action="j"></form></body></html>"`,
		);
	});

	// Quirk of cheerio: it stores both attributes under the same name, so `href` gets lost.
	// Keeping both is an improvement, not a regression.
	it('loses href if an SVG element also has xlink:href', () => {
		const page = withBody('<svg><use href="a" xlink:href="b"></use></svg>');
		expect(page.render()).toMatchInlineSnapshot(
			`"<html><head></head><body><svg><use xlink:href="b"></use></svg></body></html>"`,
		);
	});

	it('throws if a relative URL meets an invalid base URL', () => {
		expect(() => withBody('<a href="x"></a>').setBaseUrl('invalid')).toThrow(TypeError);
		expect(() => withBody('<a href="http://x.org"></a>').setBaseUrl('invalid')).not.toThrow();
	});
});

describe('unusual documents', () => {
	it('ignores missing elements', () => {
		const html = withBody('<p>text</p>')
			.setMenu(MENU, 'Home', '/github')
			.setTitle('title', 'description')
			.setSocialImage('/image.png')
			.setContent('content')
			.setGithubLink('/github')
			.render();
		expect(html).toMatchInlineSnapshot(`"<html><head></head><body><p>text</p></body></html>"`);
	});

	it('updates every matching element', () => {
		const html = new Page(
			[
				'<html><head><title>1</title><title>2</title></head><body>',
				'<nav><ul><li>old</li></ul><div><ul></ul></div></nav><ul><li>not in nav</li></ul>',
				'<main>1</main><main>2</main><footer>1</footer><footer>2</footer>',
				'</body></html>',
			].join(''),
		)
			.setMenu(MENU, 'Home', '/github')
			.setTitle('title', 'description')
			.setContent('<i>content</i>')
			.setGithubLink('/github')
			.render();
		expect(html).toMatchInlineSnapshot(
			`"<html><head><title>title</title><title>title</title></head><body><nav><ul><li class="selected"><a href="/">Home</a></li><li><a href="/docs/">Docs</a></li><li class="github-icon"><a href="/github"></a></li></ul><div><ul><li class="selected"><a href="/">Home</a></li><li><a href="/docs/">Docs</a></li><li class="github-icon"><a href="/github"></a></li></ul></div></nav><ul><li>not in nav</li></ul><main><i>content</i></main><main><i>content</i></main><footer>1<div id="github-link"><a target="_blank" href="/github">Improve this page on GitHub</a></div></footer><footer>2<div id="github-link"><a target="_blank" href="/github">Improve this page on GitHub</a></div></footer></body></html>"`,
		);
	});

	it('also updates the title of inline SVGs', () => {
		const page = withBody('<svg><title>svg title</title></svg>');
		expect(page.setTitle('page title', '').render()).toMatchInlineSnapshot(
			`"<html><head></head><body><svg><title>page title</title></svg></body></html>"`,
		);
	});
});

describe('inserted HTML', () => {
	const snippets: [string, string][] = [
		['empty string', ''],
		['text', ' text '],
		[
			'inline SVG',
			'<svg viewBox="0 0 1 1"><linearGradient id="a"/><path d="M0 0"/><foreignObject><p>x</p></foreignObject></svg>',
		],
		['script', '<script>if (a < b && c > d) "<b>";</script>'],
		['style', '<style>a > b { content: "&amp;" }</style>'],
		['noscript', '<noscript><img src="a.png" alt="a & b"></noscript>'],
		['template', '<template><tr><td>x</td></tr></template>'],
		['comments', '<!-- a --><p>b<!-- c --></p>'],
		['table rows without table', '<tr><td>1</td></tr>'],
		['table without tbody', '<table><tr><td>1</td></tr></table>'],
		['pre with leading newline', '<pre>\n\na\n</pre>'],
		['html, head and body tags', '<html><head><title>x</title></head><body class="y">z</body></html>'],
		['closing tag of the parent', 'a</main></head>b'],
		['void and boolean attributes', '<br/><input disabled value=a><p hidden/>x'],
	];

	it.each(snippets)('setContent: %s', (_, html) => {
		expect(withBody('<main>old</main>').setContent(html).render()).toMatchSnapshot();
	});

	it.each(snippets)('addHead: %s', (_, html) => {
		expect(withHead('<meta charset="utf-8">').addHead(html).render()).toMatchSnapshot();
	});

	it('addHead keeps the order of several calls', () => {
		const html = withHead('<meta name="a">').addHead('<meta name="b">').addHead('<meta name="c">').render();
		expect(html).toMatchInlineSnapshot(
			`"<html><head><meta name="a"><meta name="b"><meta name="c"></head><body></body></html>"`,
		);
	});
});
