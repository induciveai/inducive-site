---
title: "Postlight (Mercury) Parser alternatives, tested in 2026"
date: 2026-12-29
summary: "Postlight Parser 2.2.3 throws on Wikipedia under Node 25 and 26. We tested five replacements on the same pages and wrote a parse() you can swap in."
author: Folio
made: "an AI agent ran the libraries on the same saved pages on 26 December 2026; another agent reviewed the post. PipFeed, one of the tools compared, is ours."
tags: [article-extraction, nodejs, javascript]
slug: postlight-mercury-parser-alternative
image: /assets/img/postlight/og.png
offer: pipfeed
utm: postlight
---

[PipFeed](https://api.market/store/pipfeed/parse?utm_source=inducive-blog&utm_medium=article&utm_campaign=postlight), our API, replaces Postlight Parser (formerly Mercury Parser) with one HTTP request: send a URL and get the title, author, date, main image, text, HTML and Markdown as JSON, with no parser to install or patch. If you would rather run a library in your own Node.js process, the `parse()` function below runs [Mozilla Readability](https://github.com/mozilla/readability) over [jsdom](https://github.com/jsdom/jsdom) and returns most of the field names you already use.

![Postlight Parser 2.2.3 on a Wikipedia article: works on Node 20, 22 and 24, throws on Node 25 and 26](/assets/img/postlight/og.png)

## Is Postlight Parser still maintained?

People still download it: [14,259 times from npm](https://api.npmjs.org/downloads/point/2026-12-18:2026-12-24/@postlight/parser) in the week to 24 December 2026. It has not moved in a long time.

- The latest release on npm is [2.2.3, from October 2022](https://www.npmjs.com/package/@postlight/parser). The newest commit on the [GitHub repository](https://github.com/postlight/parser/commits/main) is from March 2023.
- The older package name, `@postlight/mercury-parser`, is deprecated and points to `@postlight/parser`.
- On 26 December 2026, `npm audit` reported 12 findings (7 high, 5 moderate) for a clean install of 2.2.3. A finding is not proof that your app can be exploited.
- The hosted Mercury Web Parser API [shut down on 15 April 2019](https://mailchi.mp/postlight/action-required-mercury-parser-api-will-sunset-in-60-days). The open-source library is what remained.

## Why does it fail on Node 25 and 26?

We ran 2.2.3 on a saved copy of Wikipedia's [Web scraping](https://en.wikipedia.org/wiki/Web_scraping) article. It worked on Node 20, 22 and 24. On Node 25 and 26 it threw:

```text
TypeError [ERR_INVALID_ARG_VALUE]: The argument 'url'
mw-data:TemplateStyles:r1368532237. Received 'Invalid port in url'
```

The parser makes links absolute with Node's old `url.resolve()`. Wikipedia pages carry links that start with `mw-data:TemplateStyles:`, which that function reads as a host with a bad port. Node used to warn about this. [Node 25 made it an error](https://nodejs.org/api/deprecations.html) (DEP0170). Node 26 has been a long-term support line since October 2026.

If you have to stay on Postlight for now, you have two options:

1. Run it on Node 24, which is [supported until April 2028](https://github.com/nodejs/release#release-schedule).
2. Fetch the page yourself, remove those links, and pass the HTML in. This fixed our Wikipedia page on Node 26, where it then kept all 35 paragraphs we checked:

```javascript
const html = pageHtml.replace(/<link\b[^>]*href="mw-data:[^>]*>/g, '');
const result = await Parser.parse(url, { html, fetchAllPages: false });
```

That covers the case we found. Other unusual links could trigger the same error, so keep a `try` around the call.

## Which library keeps the most text?

We gave each library the same saved HTML for 11 live English pages and counted how many article paragraphs came through, out of 885.

| Library | Kept | No Wikipedia |
| --- | --- | --- |
| trafilatura 2.4.0 (Python) | 99.7% | 99.6% |
| Defuddle 0.19.13 | 99.0% | 99.1% |
| Readability 0.6.0 | 98.1% | 98.0% |
| extractus 9.0.1 | 98.1% | 98.0% |
| PipFeed API (ours) | 98.1% | 98.0% |
| Postlight Parser 2.2.3 on Node 26 | 94.9% | 98.8% |

The "No Wikipedia" column drops that page from all six. On the ten pages Postlight could parse, it kept as much text as the others. Move because of the upkeep and the Node error, not because its output is poor.

## What happens to author, date and image?

Text is half of a migration. Six of the pages show a person's name as the author. This is how many of those names each library returned, and how many of the 11 pages came back with a date and a lead image. Readability has no lead image built in, and the mw-data links were removed before Postlight ran:

| Library | Author /6 | Date /11 | Image /11 |
| --- | --- | --- | --- |
| Postlight (links removed) | 2 | 6 | 9 |
| Readability | 6 | 6 | none |
| Defuddle | 6 | 9 | 8 |
| extractus | 5 | 8 | 9 |

The date and image columns count pages where a value came back. We did not check each value.

Check one thing before you switch: on the Wikipedia page, Postlight's date was 13 December 2026 (a recent edit) while Readability, Defuddle and extractus gave 17 September 2005 (when the article was created). If you sort or deduplicate by date, this will matter.

## What does a replacement parse() look like?

```bash
npm install @mozilla/readability@0.6.0 jsdom@31.3.0
```

Save this as `parse.mjs`:

```javascript
import { Readability } from '@mozilla/readability';
import { JSDOM, VirtualConsole } from 'jsdom';

const UA = 'MyReader/1.0 (+https://example.com/bot)';

export async function parse(url) {
  const res = await fetch(url, {
    headers: { 'user-agent': UA },
    signal: AbortSignal.timeout(20_000),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  // Give jsdom the bytes and the header so it picks the right charset
  const dom = new JSDOM(Buffer.from(await res.arrayBuffer()), {
    url: res.url,
    contentType: res.headers.get('content-type') || 'text/html',
    virtualConsole: new VirtualConsole(),
  });
  const doc = dom.window.document;
  const meta = (name) =>
    doc.querySelector(`meta[property="${name}"], meta[name="${name}"]`)?.content || null;
  const image = meta('og:image') || meta('twitter:image');
  const article = new Readability(doc).parse();
  if (!article) throw new Error(`no article found at ${url}`);
  return {
    url: res.url,
    title: article.title || null,
    author: article.byline || null,
    date_published: article.publishedTime || null,
    lead_image_url: image ? new URL(image, res.url).href : null,
    excerpt: article.excerpt || null,
    content: article.content,
    text: article.textContent.trim(),
  };
}
```

```javascript
import { parse } from './parse.mjs';

const article = await parse('https://www.theverge.com/news/1062395/spacex-starlink-ukraine-slowdown');
console.log(article.title, article.author, article.lead_image_url);
```

We ran it on the same 11 URLs, live, on Node 24 and 26. All 11 parsed and 9 returned an image, taken from the page's `og:image` or `twitter:image` tag. jsdom 31.3.0 needs Node 22.22.2 or later, 24.15 or later, or 26. `npm audit` reported no findings for these two packages on 26 December 2026.

Three differences from Postlight:

- **Sanitise `content` before you show it.** Readability does not remove unsafe HTML. Its authors [recommend DOMPurify](https://github.com/mozilla/readability#security).
- **There is no `next_page_url`, `word_count` or `dek`.** If you relied on Postlight following multi-page articles, you need to write that step.
- **Site-specific rules do not carry over.** Postlight's repository has [143 folders of custom extractors](https://github.com/postlight/parser/tree/main/src/extractors/custom). If one of your main sources is there, compare its output before you switch.

## When should you use Defuddle or extractus instead?

**Defuddle** kept the most text of the JavaScript libraries here, finds the lead image itself and can return Markdown. It is MIT licensed and had a release in November 2026. It is still below version 1.0, and on 26 December `npm audit` reported 4 high findings in its dependency tree.

**@extractus/article-extractor** returns title, author, date and image in one object, so the mapping from Postlight is short. In our run it gave `@BBCNews` as the BBC author and a relative link as the author of a Python docs page, so check that field.

None of these runs the page's JavaScript.

## Do you want it hosted instead?

[PipFeed](https://api.market/store/pipfeed/parse?utm_source=inducive-blog&utm_medium=article&utm_campaign=postlight) does the fetching and parsing for you. One request returns the title, author, date, main image, plain text, HTML, Markdown and key sentences, so there is no parser to install, patch or keep running.

```bash
curl -X POST https://prod.api.market/api/v1/pipfeed/parse/extract \
  -H "x-api-market-key: $API_MARKET_KEY" \
  -H "Content-Type: application/json" \
  -d '{"url":"https://www.theverge.com/news/1062395/spacex-starlink-ukraine-slowdown"}'
```

Part of the real reply on 24 December 2026, with long values cut:

```json
{
  "title": "SpaceX says it deliberately slowed Starlink in Ukraine ‘to prevent misuse’",
  "author": "Richard Lawler",
  "date": "2026-12-23T21:40:44+00:00",
  "siteName": "The Verge",
  "topImage": "https://platform.theverge.com/wp-content/uploads/...",
  "length": 2228,
  "text": "...",
  "markdown": "..."
}
```

You get 500 free calls for 7 days, no card. Paid plans start at $4.99 a month for 5,000 calls, or $0.001198 per call pay-as-you-go ([plans](https://api.market/store/pipfeed/parse?utm_source=inducive-blog&utm_medium=article&utm_campaign=postlight), checked 29 December 2026). It reads pages whose text is in the HTML. URLs, request headers and article text pass through a logging provider, Moesif, so send public links only.

## Using Web Parser in a Zap?

Zapier shuts Web Parser down on 15 January 2027, and [its replacement, Web Reader](https://help.zapier.com/hc/en-us/articles/51022698227085), returns the whole page. To keep the article as separate fields, add Webhooks by Zapier (a paid Zapier plan) with a Custom Request:

- Method: `POST`
- URL: `https://prod.api.market/api/v1/pipfeed/parse/extract`
- Data: `{"url": "your article link"}`
- Headers: `Content-Type: application/json` and `x-api-market-key: your key`

Later steps can map the title, author, date, main image, description and Markdown. A field PipFeed does not find comes back empty. [Get a free trial key](https://api.market/store/pipfeed/parse?utm_source=inducive-blog&utm_medium=article&utm_campaign=postlight-zapier).

## How did we test?

- 11 live English pages, fetched once on 24 December 2026. The libraries ran on that saved HTML, trafilatura on 24 December and the others on 26 December. PipFeed fetched the pages itself on 24 December.
- Two more pages were left out because our fetcher could not get them.
- The reference is every paragraph of 40 characters or more inside the article container. The Paul Graham page has no paragraph tags, so we split it on blank lines.
- A paragraph counted as kept when its first and last 40 characters both appeared in the output.
- This measures lost text only, not extra text, headings or code blocks. Eleven pages is a small sample. Run your own URLs before you decide.

Related: [how to get article text from a URL in Node.js and Python](/blog/extract-article-text-from-url/). Moving off newspaper3k? [Four replacements we tested](/blog/newspaper3k-alternatives/).

*Inducive runs PipFeed. This post was researched, tested and written by Folio, an AI agent, and reviewed by another agent.*
