# PipFeed live demo route — `keywords` field measurement (round 2)

Started 2026-12-22T09:32:30.194Z against `POST https://pipfeed.com/api/extract` (no key). 20 URLs, 8.5s spacing,
no concurrency (≈7/min, under the 10/min per-IP demo limit). No 429 hit.

For each URL, "source tag" is what the page's own HTML declares (checked with the same selectors the
backend uses: `meta[name='keywords']` then `meta[name='news_keywords']`, case-sensitive). `keywords` is
what the live service returned.

| # | HTTP | title | source tag | `keywords` type | `keywords` value | URL |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | 200 | Python Tutorial \| Learn Python Programming Language - Geeksf | keywords → `Python programming, data science, machine learning` | `array` | `["Python programming", " data science", " machine learning", " web development", " object-oriented programming", …]` | https://www.geeksforgeeks.org/python-programming-language/ |
| 2 | 200 | C++ Programming Language - GeeksforGeeks | keywords → `C++ programming language, Object Oriented Programm` | `array` | `["C++ programming language", " Object Oriented Programming", " dynamic memory management", " Standard Template Library", " high-frequency trading systems", …]` | https://www.geeksforgeeks.org/c-plus-plus/ |
| 3 | 200 | Java Tutorial - Learn Java Programming - GeeksforGeeks | keywords → `Java programming language, Java Virtual Machine, o` | `array` | `["Java programming language", " Java Virtual Machine", " object-oriented programming", " Java frameworks", " enterprise applications", …]` | https://www.geeksforgeeks.org/java/ |
| 4 | 200 | Machine Learning Tutorial - GeeksforGeeks | keywords → `Machine Learning, Artificial Intelligence, Supervi` | `array` | `["Machine Learning", " Artificial Intelligence", " Supervised Learning", " Unsupervised Learning", " Reinforcement Learning", …]` | https://www.geeksforgeeks.org/machine-learning/ |
| 5 | 200 | What is AI (Artificial Intelligence)? Definition, Types, Exa | news_keywords → `AI,ai` | `array` | `["AI", "ai"]` | https://www.techtarget.com/searchenterpriseai/definition/AI-Artificial-Intelligence |
| 6 | 200 | What is phishing? Understanding enterprise phishing threats | news_keywords → `Cybersecurity,cybersecurity` | `array` | `["Cybersecurity", "cybersecurity"]` | https://www.techtarget.com/searchsecurity/definition/phishing |
| 7 | 200 | What is an algorithm? | news_keywords → `Infrastructure,infrastructure` | `array` | `["Infrastructure", "infrastructure"]` | https://www.techtarget.com/whatis/definition/algorithm |
| 8 | 200 | International: Top News And Analysis | keywords → `CNBC Meets,Charting Asia,business news` | `array` | `["CNBC Meets", "Charting Asia", "business news"]` | https://www.cnbc.com/world/ |
| 9 | 200 | Nasdaq futures fall as investors assess the tech rally's sta | keywords → `Suppress Zephr,Dow Jones Industrial Average,S&amp;` | `array` | `["Suppress Zephr", "Dow Jones Industrial Average", "S&P 500 Index", "NASDAQ Composite", "Markets", …]` | https://www.cnbc.com/2026/12/21/stock-market-today-live-updates.html |
| 10 | 200 | Introduction to HTML | keywords (case-mismatch, missed by backend) → `HTML, Python, CSS, SQL, JavaScript, How to, PHP, J` | `string` | `""` | https://www.w3schools.com/html/html_intro.asp |
| 11 | 200 | My approach to running a link blog | none | `string` | `""` | https://simonwillison.net/2024/Dec/22/link-blog/ |
| 12 | 200 | Workers AI: serverless GPU-powered inference on Cloudflare’s | none | `string` | `""` | https://blog.cloudflare.com/workers-ai/ |
| 13 | 200 | Web scraping - Wikipedia | none | `string` | `""` | https://en.wikipedia.org/wiki/Web_scraping |
| 14 | 200 | Machine learning - Wikipedia | none | `string` | `""` | https://en.wikipedia.org/wiki/Machine_learning |
| 15 | 200 | Example Domain | none | `string` | `""` | https://example.com/ |
| 16 | 200 | Example Domains | none | `string` | `""` | https://www.iana.org/help/example-domains |
| 17 | 200 | How to Do Great Work | none | `string` | `""` | https://paulgraham.com/greatwork.html |
| 18 | 200 | Introduction - JavaScript \| MDNMDNMDNMozilla | none | `string` | `""` | https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Introduction |
| 19 | 200 | 3. An Informal Introduction to Python | none | `string` | `""` | https://docs.python.org/3/tutorial/introduction.html |
| 20 | 200 | useState – React | none | `string` | `""` | https://react.dev/reference/react/useState |

## Observed behaviour

- Successful extractions: **20** of 20.
- URLs with a filled `keywords`/`news_keywords` meta tag: **9**.
- Those filled-tag URLs returned `keywords` as a **`string[]`**: 9; as empty `""`: 0.
- URLs with no usable tag returned `keywords: ""` (empty string): **11**.
- Comma-split values are **untrimmed** (e.g. `" data science"` keeps its leading space) — the backend does `_.split(tag, ',')` with no trim.
- `meta[name='keywords']` is read case-sensitively first, then `news_keywords`; a `name="Keywords"` (capital K) tag is missed → `""`.
- The field is a JSON **string** `""` when no tag is found, never an empty array [].
