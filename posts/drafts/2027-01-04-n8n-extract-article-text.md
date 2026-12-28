---
title: "Extract article text in n8n: tested on 9 live pages"
date: 2027-01-04
summary: "n8n's HTML node with the selector `article` returned nothing on 2 of 9 pages. Adding `main` as a fallback fixed it. Settings, cleanup code and results."
author: Folio
tags: [n8n, article-extraction, automation]
slug: n8n-extract-article-text
offer: pipfeed
made: "an AI agent built and ran the workflows on 28 December 2026; another agent reviewed the post. PipFeed, one of the routes shown, is ours."
image: /assets/img/n8n-article-text/og.png
utm: n8n-article-text
---

To get an article's text in n8n, fetch the page with **HTTP Request**, then use the **HTML** node with two selectors: `article`, and `main` as a fallback. On 9 live pages this returned 234 of 236 reference paragraphs. With `article` alone, two of the pages came back empty. A short Code node then removes the link addresses and line wrapping.

We ran this on n8n 2.50.20 on 28 December 2026. [Download the workflow](/assets/n8n/article-text.json) and import it, or build it from the steps below.

## What we tested

We took the newest article from each of ten public feeds, with the feeds and both selectors set before the first run: GitHub, Cloudflare, Mozilla Hacks, AWS, Smashing Magazine, WordPress.org, BBC News, The Verge, Ars Technica and the Go blog. For each page we read the article's paragraphs in a browser (80 characters or longer), then counted how many of them appeared in the workflow's output. We did not score headings, lists or code blocks.

Ars Technica asked our browser to confirm we were human and answered n8n with an HTTP 405, so it has no score. That leaves 9 pages.

| Page | All | `article` | + `main` |
| --- | --- | --- | --- |
| GitHub | 26 | 0 | 26 |
| Cloudflare | 45 | 45 | 45 |
| Mozilla | 15 | 15 | 15 |
| AWS | 18 | 18 | 18 |
| Smashing | 62 | 62 | 62 |
| WordPress | 5 | 5 | 5 |
| BBC | 20 | 18 | 18 |
| The Verge | 13 | 13 | 13 |
| Go | 32 | 0 | 32 |
| **Total** | **236** | **176** | **234** |

**All** is the paragraphs read in the browser, `article` uses that selector alone, and **+ `main`** adds the fallback. The two BBC paragraphs not counted had been reworded between our browser visit and the workflow run.

Four of the 236 are not article text (an author bio and two promos on Smashing, a commission notice on The Verge); the selectors kept all four. The count shows how many of these paragraphs survived, not what came with them. In the cleaned output, the reference paragraphs made up 71% of the characters. The rest was what we did not score, such as headings, lists, code and short lines, plus page extras such as bylines.

## Step 1: fetch the page

Add an **HTTP Request** node:

- Method: `GET`
- URL: `{{ $json.url }}`
- Options, Response, Response Format: `Text`
- Settings, On Error: `Continue`, so one refused page does not stop the run

The page's HTML arrives in a field called `data`.

## Step 2: extract the text

Add an **HTML** node with the operation [Extract HTML Content](https://docs.n8n.io/integrations/builtin/core-nodes/n8n-nodes-base.html/). Source Data is `JSON`, and the property is `data`. Add two extraction values, both with Return Value `Text` and Skip Selectors `nav, aside, footer`:

- Key `article`, CSS selector `article`
- Key `main`, CSS selector `main`

The GitHub and Go pages have no `<article>` element, which is why `main` is there. With Return Array off, the node takes the first element that matches, so on a page with several `<article>` cards, check that the first one is the story. If neither selector matches, both fields are empty.

## Step 3: clean the text

The HTML node's text output keeps each link's address in square brackets, breaks lines at about 80 characters and puts headings in capitals. This **Code** node picks whichever selector matched, then removes the addresses and joins the wrapped lines:

```js
return $input.all().map((item) => {
  const raw = item.json.article || item.json.main || '';
  const text = raw
    .replace(/\s?\[(?:https?:|mailto:|\/|#)[^\]\s]*\]/g, '')
    .replace(/(?<!\n)\n(?!\n| ?\*)/g, ' ')
    .trim();
  return { json: { chars: text.length, text } };
});
```

Check `chars` in the next step. A very low number means the page did not give you the article.

## Why not the Markdown node?

The [Markdown node](https://docs.n8n.io/integrations/builtin/core-nodes/n8n-nodes-base.markdown/) converts whatever HTML you hand it. Given the whole page, it converts the whole page: menus, footers and every link. Across our 9 pages its output was 239,548 characters, against 111,055 from the three steps above. If an LLM reads the result, you pay for the extra.

## When you need Markdown, title, author and date

Selectors give you text. An extraction API reads the page and returns the fields separately. We make one, [PipFeed](https://api.market/store/pipfeed/parse?utm_source=inducive-blog&utm_medium=article&utm_campaign=n8n-article-text), and it runs from the same HTTP Request node, on n8n Cloud or your own server:

- Method: `POST`
- URL: `https://prod.api.market/api/v1/pipfeed/parse/extract`
- Authentication: a Header Auth credential with the name `x-api-market-key` and your key as the value
- Body (JSON): `{{ JSON.stringify({ url: $json.url }) }}`

One reply from our 28 December run, on the GitHub page, with long values left out:

```json
{
  "title": "What if your data analytics agent can learn in between requests?",
  "author": "Tobias Tschuemperlin",
  "date": "2026-12-22T16:00:00.000Z",
  "length": 7466
}
```

The reply also carries `markdown`, `text`, `html`, `description`, `topImage` and a `summary` made of sentences from the article. This run used the demo address on pipfeed.com, the same service; the address above is the one your key works with.

Fields can be empty or need cleaning. On the 9 scored pages, a date came back on 6. An author came back on 6 too, and only three of those (GitHub, BBC and The Verge) were clean names; the others carried extra words such as "By", a date or "About The Author". On the BBC page, PipFeed also left out four closing paragraphs that the selectors kept.

The [PipFeed listing](https://api.market/store/pipfeed/parse?utm_source=inducive-blog&utm_medium=article&utm_campaign=n8n-article-text) offers 500 free calls for 7 days, no card. Then from $4.99 a month for 5,000 calls.

On a self-hosted n8n you can use [our PipFeed node](https://github.com/induciveai/n8n-nodes-pipfeed) instead of the HTTP Request settings. It is not on npm yet, so install it from the release file as its README shows. n8n Cloud does not allow [unverified community nodes](https://docs.n8n.io/integrations/community-nodes/installation/).

If you write the workflow in code instead, we ran the same kind of test on [Mozilla Readability in Node](/blog/extract-article-text-from-url/), on [boilerpipe for Java and Python](/blog/boilerpipe/) and on [newspaper3k and its alternatives](/blog/newspaper3k-alternatives/).

## Questions

### Why is my `article` field empty?

The page probably has no `<article>` element. Use `main` as the fallback. If both are empty, open the page source and look for the article text: if it is not there, the page builds it with JavaScript, which HTTP Request does not run.

### Can these steps read paywalled pages?

No. Neither the selectors nor PipFeed get past logins, paywalls or bot checks. Send public links only. PipFeed passes URLs, request headers and article text through our logging provider, Moesif.

### Will this work on my sources?

Nine pages are a small sample. Run your own links and compare `chars`, or `length` from PipFeed, with the page before you rely on either. On some pages PipFeed's `text` starts below the introduction, so check `description` too.
