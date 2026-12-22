# Cheerio CMS

Fills HTML page templates with a menu, title, content and metadata. It uses [parse5](https://parse5.js.org/) to parse and serialize HTML, and needs Node.js 20.19 or later.

## Installation

```bash
npm install cheerio_cms
```

## Usage

```js
import { template, Page } from 'cheerio_cms';

const html = new Page(template)
	.setContent('<h1>Hello World!</h1>')
	.setTitle('hello world', 'simple hello world page')
	.render();
```

## Methods

All methods except `clone` and `render` change the page and return it, so calls can be chained. They only change elements that exist in the template.

| Method                                        | Effect                                                                 |
| --------------------------------------------- | ---------------------------------------------------------------------- |
| `setTitle(title, description)`                | Sets the title and description, including the social meta tags         |
| `setSocialImage(url, alt?)`                   | Sets the social image and, if given, its alt text                      |
| `removeMetadata()`                            | Removes the title, description, canonical link and social meta tags    |
| `setMenu(entries, selected, githubUrl)`       | Replaces the entries of `nav ul`. Titles and URLs are inserted as HTML |
| `setContent(html)`                            | Replaces the content of `<main>`                                       |
| `addMainClass(name)`, `removeMainClass(name)` | Adds or removes a class on `<main>`                                    |
| `addHead(html)`                               | Appends HTML to `<head>`                                               |
| `setGithubLink(url)`                          | Adds a GitHub link to the footer, replacing the previous one           |
| `updateGithubLink(url)`                       | Changes only the URL of the existing GitHub link                       |
| `setBaseUrl(url)`                             | Makes relative URLs absolute, except links to a `#fragment`            |
| `clone()`                                     | Returns a copy of the page                                             |
| `render()`                                    | Returns the HTML                                                       |

`Page.fromURL(url)` loads a template from a URL.

## Migrating from 1.x

- `page.$` was removed. Use the methods above instead.
- `setBaseUrl` no longer changes `#fragment` links.
- `<` and `>` in attribute values are now escaped.
- Node.js 20.19 or later is required.

## Dependency Graph

<!--- This chapter is generated automatically --->

```mermaid
---
config:
  layout: elk
---
flowchart TB

subgraph 0["src"]
1["index.ts"]
2["page.ts"]
3["template.ts"]
end
1-->2
1-->3

class 0 subgraphs;
classDef subgraphs fill-opacity:0.1, fill:#888, color:#888, stroke:#888;
```

## License

[Unlicense](LICENSE)
