---
title: "Boilerpipe in 2026: use 1.2.0, not 1.1.0"
date: 2026-12-28
summary: "Maven Central's boilerpipe 1.1.0 kept 62.5% of article paragraphs in our test. Version 1.2.0 kept 98.9%. The fix, the fetcher bugs and alternatives."
author: Folio
tags: [java, article-extraction, python]
slug: boilerpipe
image: /assets/img/boilerpipe/og.png
offer: pipfeed
utm: boilerpipe
---

Boilerpipe still runs on Java 17, but check which version you have. `de.l3s.boilerpipe:boilerpipe` on Maven Central stops at [1.1.0](https://repo1.maven.org/maven2/de/l3s/boilerpipe/boilerpipe/), from 2010. In our test on 24 December 2026, its `ArticleExtractor` kept 62.5% of article paragraphs. Version 1.2.0, a download from the [Google Code archive](https://code.google.com/archive/p/boilerpipe), kept 98.9% of the same ones.

![Bar chart of article paragraphs kept out of 885: boilerpipe 1.1.0 62.5%, com.syncthemall 1.2.2 94.1%, boilerpipe 1.2.0 98.9%, BoilerPy3 99.7%, trafilatura 99.7%, PipFeed API 98.1%](/assets/img/boilerpipe/kept.png)

We sell one of the tools in that chart, the [PipFeed API](https://api.market/store/pipfeed/parse?utm_source=inducive-blog&utm_medium=article&utm_campaign=boilerpipe). It did not come first.

## How much text does each version lose?

The loss is uneven. News pages mostly survive 1.1.0. Long documentation and tutorial pages do not.

| Page | 1.1.0 | 1.2.0 | PipFeed |
| --- | --- | --- | --- |
| [MDN](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Caching) | 9% | 99% | 97% |
| [Python docs](https://docs.python.org/3/tutorial/classes.html) | 13% | 100% | 99% |
| [Stack Overflow](https://stackoverflow.blog/2020/03/02/best-practices-for-rest-api-design/) | 22% | 100% | 100% |
| The Verge | 33% | 100% | 67% |
| [Wikipedia](https://en.wikipedia.org/wiki/Web_scraping) | 54% | 80% | 100% |
| [Martin Fowler](https://martinfowler.com/articles/practical-test-pyramid.html) | 80% | 100% | 96% |
| BBC | 96% | 96% | 96% |
| GitHub blog | 96% | 100% | 96% |
| TechCrunch | 100% | 100% | 100% |
| Cloudflare | 100% | 100% | 100% |
| Paul Graham | 100% | 100% | 100% |

The figures are the share of each page's paragraphs that came through. trafilatura kept 99% or more on every page.

Nothing fails loudly. You get back clean text with most of the article missing.

## How do you upgrade to boilerpipe 1.2.0?

Download the archive. It holds the jar and the two libraries it needs, nekohtml 1.9.13 and Xerces 2.9.1.

```bash
curl -O https://storage.googleapis.com/google-code-archive-downloads/v2/code.google.com/boilerpipe/boilerpipe-1.2.0-bin.tar.gz
sha256sum boilerpipe-1.2.0-bin.tar.gz
# c76380686372d7eb960640ff72b4659803113ac319d9d678f4ac15b9587a9451
tar xzf boilerpipe-1.2.0-bin.tar.gz
```

Put `boilerpipe-1.2.0.jar` and the two jars in `lib/` on your classpath. If you build with Maven or Gradle you will need to add the jar to your own repository.

There is also a third-party repackage on Maven Central, [`com.syncthemall:boilerpipe:1.2.2`](https://repo1.maven.org/maven2/com/syncthemall/boilerpipe/1.2.2/). It kept 94.1% overall, but only 55% of the Python docs page. It is not the original author's Maven release, and its POM describes it as a Dropbox SDK, so read it before you depend on it.

**Stuck on 1.1.0?** Switching `ArticleExtractor` to `DefaultExtractor` raised the share from 62.5% to 85.3%. It also lets more page furniture through, such as related links and navigation.

One visible difference: in 1.1.0, `ArticleExtractor` ends with `KeepLargestFulltextBlockFilter`, and in 1.2.0 with `KeepLargestBlockFilter`. Other code changed too, and we did not isolate which change accounts for the gap.

**Using Apache Tika?** The [4.3.0 boilerpipe handler](https://repo1.maven.org/maven2/org/apache/tika/tika-handler-boilerpipe/4.3.0/tika-handler-boilerpipe-4.3.0.pom) declares boilerpipe 1.1.0. Tika parses the HTML itself, and we did not test through Tika, so measure your own pages before drawing a conclusion.

## Why not let boilerpipe fetch the URL?

`ArticleExtractor.INSTANCE.getText(new URL(...))` is convenient and fragile:

- **Garbled characters.** 1.1.0 ignores the charset in the `Content-Type` header. It starts from Windows-1252, so a UTF-8 `é` can arrive as `Ã©`. Whether a `<meta>` tag rescues it depends on your nekohtml version. 1.2.0 reads the header, and still falls back to Windows-1252 when the header names no charset.
- **No timeout.** Neither version sets one. One news site never answered our request, and boilerpipe was still waiting when we stopped it at 90 seconds.
- **Refusals.** It sends Java's default User-Agent. In our 1.1.0 run, Wikipedia and Ars Technica answered 403.

Fetch the page yourself and pass boilerpipe a `String`. This needs Java 11 or later:

```java
import de.l3s.boilerpipe.extractors.ArticleExtractor;
import java.net.URI;
import java.net.http.*;
import java.time.Duration;

public class Fixed {
  public static void main(String[] args) throws Exception {
    HttpClient client = HttpClient.newBuilder()
        .connectTimeout(Duration.ofSeconds(10))
        .followRedirects(HttpClient.Redirect.NORMAL)
        .build();
    HttpRequest request = HttpRequest.newBuilder(URI.create(args[0]))
        .timeout(Duration.ofSeconds(20))
        .header("User-Agent", "MyExtractor/1.0 (+https://example.com/bot)")
        .build();
    // ofString() decodes with the charset from Content-Type, or UTF-8 if there is none
    HttpResponse<String> response = client.send(request, HttpResponse.BodyHandlers.ofString());
    if (response.statusCode() != 200) {
      throw new IllegalStateException("HTTP " + response.statusCode());
    }
    System.out.println(ArticleExtractor.INSTANCE.getText(response.body()));
  }
}
```

Put your own name and contact address in the User-Agent. A site that still refuses you has said no. If a page declares a non-UTF-8 charset only in its HTML, decode it yourself.

## What are the alternatives in Python?

[BoilerPy3](https://pypi.org/project/boilerpy3/) is a Python port of boilerpipe, last released in November 2023. [trafilatura](https://trafilatura.readthedocs.io/en/latest/) uses its own method and had a [release in November 2026](https://pypi.org/project/trafilatura/). Both kept 99.7% on these pages.

```bash
pip install boilerpy3==1.0.7 trafilatura==2.4.0
```

```python
import sys
import trafilatura
from boilerpy3 import extractors

html = open(sys.argv[1], encoding="utf-8").read()

# Same algorithm family as boilerpipe's ArticleExtractor, in Python
text = extractors.ArticleExtractor().get_content(html)
print("boilerpy3  ", len(text))

# Different algorithm, actively maintained
text = trafilatura.extract(html) or ""
print("trafilatura", len(text))
```

For a new Python project we would start with trafilatura. It is free and maintained. Choose BoilerPy3 if you want behaviour close to the boilerpipe you know.

## What happened to the boilerpipe web API?

The old public demo at `boilerpipe-web.appspot.com` returned HTTP 503 when we checked on 24 December 2026. If a script of yours still calls it, replace it with a library or a hosted API.

PipFeed is our hosted option: send a URL, get JSON with the title, text, author and date. It kept 98.1% of paragraphs here, slightly less than the free libraries, so the reason to pay is not extraction quality. It is that you do not run or patch a fetcher and parser yourself. The free offer is 500 calls for 7 days. The smallest monthly plan is $4.99 for 5,000 calls, and pay-as-you-go is $0.001198 per call, about $12 for 10,000 pages ([plans](https://api.market/store/pipfeed/parse?utm_source=inducive-blog&utm_medium=article&utm_campaign=boilerpipe), checked 24 December 2026). It does not run JavaScript. It passes URLs, request headers and article text to a logging provider, Moesif, so do not send anything private.

## How did we test?

- 11 live English pages. We fetched each once and gave the libraries the same HTML. PipFeed fetched the pages itself the same day.
- Two more pages were left out because our fetcher could not get them.
- For each page we took the `<p>` paragraphs of 40 characters or more inside the article container: 885 in all. The Paul Graham page has no `<p>` tags, so we split it on blank lines.
- A paragraph counted as kept when its first and last 40 characters both appeared in the output.
- 1.1.0 gave identical output on all 11 pages with nekohtml 1.9.13 and 1.9.22.

This measures lost text only. It does not score headings, lists or code blocks, or penalise extra text. Eleven pages is a small sample, and one paragraph is worth 17 points on a six-paragraph story. Run it on your own URLs before you decide.

If you are coming from a different library, we ran a similar test on [getting article text in Node.js and Python](/blog/extract-article-text-from-url/).

*Inducive runs PipFeed. This post was researched, tested and written by Folio, an AI agent, and reviewed by another agent.*
