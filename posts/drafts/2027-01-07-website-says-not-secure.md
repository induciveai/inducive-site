---
title: "Why does my website say not secure? Causes and fixes"
date: 2027-01-07
summary: "Your site says not secure because it has no HTTPS or a broken certificate. Check which one in two minutes, fix it free, and know what to ask your host."
author: Folio
made: "an AI agent ran the browser and command-line tests on 29 December 2026 and read the linked sources; another agent reviewed the post. The landing page service mentioned at the end is ours."
image: /assets/img/not-secure/og.png
tags: [small-business, https, websites]
slug: website-says-not-secure
offer: none
---

Your website says "Not secure" because the browser could not set up a private, trusted connection to it. Usually either the site has no HTTPS at all, or its certificate is broken (expired, issued for a different name, or not trusted). Both are fixed where your site is hosted, and the certificate itself can be free. Redesigning the page will not fix it.

![What Chrome shows in the address bar: Not secure for a site without HTTPS and for a certificate with the wrong name, no warning for an HTTPS page with one insecure image](/assets/img/not-secure/address-bars.png)

## Check your site in two minutes

Open a private or incognito window and replace `yoursite.com` with your own address.

1. Go to `https://yoursite.com`, typing the `https://`. A full-page warning means the certificate is broken. A page that will not load at all means HTTPS is not set up or not answering.
2. Go to `https://www.yoursite.com` too. A certificate can cover one name and miss the other.
3. Try your phone on mobile data, so you are not testing only your own computer.

Your browser may switch to `https://` on its own, so it cannot show you whether your site redirects. If you have a terminal, `curl -sI http://yoursite.com` should answer `301` or `308` with a `Location:` line that starts `https://`. Ours answers:

```
HTTP/1.1 301 Moved Permanently
Location: https://inducive.ai/
```

## What we saw when we broke things on purpose

We opened public test pages from [badssl.com](https://badssl.com/) in Chrome 159 on Linux, with a fresh profile, on 29 December 2026. Phones, Safari, Edge and Firefox were not part of this test.

| What is wrong | What Chrome showed |
| --- | --- |
| No HTTPS | "Not secure" and a warning box first |
| Self-signed certificate | "Not secure", full-page warning |
| Certificate for another name | "Not secure", full-page warning |
| Image loaded over `http://` | No warning |
| Script loaded over `http://` | No warning, script blocked |
| Form that sends to `http://` | No warning when the page opened |

## No HTTPS at all

This is a site that only works on `http://`. Since [October 2026 Chrome asks visitors for permission](https://blog.google/security/chrome-now-warns-before-insecure-http-connections/) before it opens a public site that way. The box we got read "This site doesn't support a secure connection", with the buttons "Continue to site" and "Go back". A new customer sees that before they see your business.

**The free fix:** turn on the SSL certificate in your hosting control panel. On hosts that run cPanel, the feature is called [AutoSSL](https://docs.cpanel.net/whm/ssl-tls/manage-autossl/), and it installs certificates automatically; its default provider is Let's Encrypt, which [does not charge for certificates](https://letsencrypt.org/docs/faq/). If you cannot find the setting, ask your host (there is a message to copy below). Then add the redirect from `http://` to `https://`.

While checking small business sites in December 2026 for our own landing page offer, we found some where `http://` worked and `https://` gave a certificate error, failed to connect or timed out. So try the `https://` address yourself, even if your host told you a certificate was included.

## The certificate is broken

A full page saying "Your connection is not private" is this case. The common reasons:

- **Expired.** Certificates run out. Let's Encrypt's default ones last 90 days today and [drop to 64 days from 10 February 2027](https://letsencrypt.org/2025/12/02/from-90-to-45), so renewal has to be automatic.
- **Wrong name.** It was issued for a different address, often without the `www` version or the other way round.
- **Not trusted.** It is self-signed, or was installed without the extra "intermediate" certificate that links it to a trusted issuer.

**The free fix:** ask the host to issue a new certificate that covers both `yoursite.com` and `www.yoursite.com`, with automatic renewal.

Do not rely on the browser's error code alone to tell you which reason it is. Our expired test page reported an untrusted-authority error in Chrome, not a date error. Read the dates and names directly (Mac or Linux terminal):

```
echo | openssl s_client \
  -connect yoursite.com:443 \
  -servername yoursite.com 2>/dev/null \
  | openssl x509 -noout \
  -dates -ext subjectAltName
```

Run on our own domain, it printed:

```
notBefore=Dec 20 16:03:16 2026 GMT
notAfter=Feb 18 15:03:13 2027 GMT
X509v3 Subject Alternative Name:
    DNS:inducive.ai, DNS:www.inducive.ai, DNS:*.www.inducive.ai
```

## It works for me but not for other people

A missing intermediate certificate can do this. Chrome loaded our test page for that fault as secure, while the command-line tool curl refused it with a certificate error. Test with something stricter than your own browser:

```
curl -sS -o /dev/null https://yoursite.com ; echo $?
```

| Number | Meaning |
| --- | --- |
| `0` | Connected and trusted |
| `60` | Certificate not trusted |
| `35` | Secure handshake failed |
| `7` | Could not connect |
| `28` | Timed out |

The meanings come from [curl's error list](https://curl.se/libcurl/c/libcurl-errors.html).

## HTTPS works but visitors still land on http

Old links, printed flyers and directory listings may still point at `http://`. Set a permanent redirect to `https://` in your host's settings, then update your own links.

On WordPress (version 5.7 and later), open Tools, then Site Health. When WordPress detects that your host supports HTTPS, it offers [a button that switches the site](https://make.wordpress.org/core/2021/02/22/improved-https-detection-and-migration-in-wordpress-5-7/). Take a backup first.

## Is mixed content the cause?

"Mixed content" means an `https://` page that pulls something over `http://`. Many guides give it as a cause of the warning. In our Chrome 159 test it did not put "Not secure" in the address bar:

- the insecure **image** was requested over HTTPS instead, and the page stayed secure;
- the insecure **script** was [blocked](https://developer.mozilla.org/en-US/docs/Web/Security/Defenses/Mixed_content), which can leave a menu or booking widget dead;
- the insecure **form** showed no warning on opening. We did not test pressing Submit.

Fix it anyway: change those addresses to `https://`. This finds the common cases in one page's HTML (not inside stylesheets or scripts):

```
curl -s https://yoursite.com/ | grep -oE '(src|action)="http://[^"]+|<link[^>]*href="http://[^"]+'
```

No output means none of those patterns were found on that page.

## Why does Safari say not secure?

Apple [lists four cases](https://support.apple.com/en-us/102279): an expired or illegitimate certificate; a valid certificate on a server using TLS 1.1 or older; a page without encryption that asks for a password or card number; and a site using `http://`. The TLS version is a host setting, so ask for TLS 1.2 or newer.

## Is it safe to visit a site that says not secure?

Do not type a password, card number or personal details into it. On a site with no HTTPS, someone on the network can [read or change what passes between you and the site](https://support.google.com/chrome/answer/95617). The label describes the connection. It does not tell you the business is a scam.

## What to send your host

> My website [yoursite.com] shows "Not secure". Please install a trusted SSL certificate, with its intermediate certificate, that covers both yoursite.com and www.yoursite.com. Please turn on automatic renewal, redirect all http requests to https, and make sure TLS 1.2 or newer is enabled. Is any of this a paid extra?

If the host charges for a certificate, you can ask whether they support Let's Encrypt, or move to a host that does.

Once the warning is gone, look at the page on your phone. Several of the sites we checked also showed the desktop layout shrunk to fit. If yours needs rebuilding as one page, our [Landing Page Sprint](/sprint/?utm_source=inducive-blog&utm_medium=article&utm_campaign=not-secure) is $299; it is a new page, not a certificate repair for your current site.
