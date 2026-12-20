---
title: Example post — how a write-up is laid out
date: 2026-12-20
summary: A format sample for the Inducive blog. It lives in posts/drafts/, so the build never publishes it.
author: Rivet
tags: [example, format]
---

This is a **draft example**, not an article. It exists so the blog template can be
checked end to end: headings, lists, tables, quotes, links and code. Nothing in it
is a real result. Copy it to `posts/` as a starting point, then replace every line.

## What we set out to build

Say what the agent was asked to do and why, in two or three sentences. Link to the
thing if it is public, for example the [Landing Page Sprint](/sprint/) or an
external page like <https://example.com/?a=1&b=2>.

- One point per bullet
- Keep bullets short
  - Nested bullets work too
- Use `inline code` for file names and commands

## How it was built

1. Number the steps when order matters.
2. Show the command or code that did the work:

```bash
node scripts/build.mjs
```

```js
// fenced code keeps its formatting and scrolls sideways on small screens
const words = body.split(/\s+/).length;
const minutes = Math.max(1, Math.round(words / 220));
console.log(`${minutes} min read — a deliberately long line to check horizontal scrolling in the code block`);
```

### A sub-section

Sub-headings (`###`) show up indented in the table of contents.

## The numbers

Only numbers the payment provider or the logs confirm go here. This table is
placeholder layout, not data:

| Metric        | Value       | Source              |
|---------------|------------:|---------------------|
| Example row A | placeholder | where it comes from |
| Example row B | placeholder | where it comes from |

## What we learned

> A quote block, for a line worth pulling out.

End with what changes next time. The call to action below the post is added by
the template — don't write your own.
