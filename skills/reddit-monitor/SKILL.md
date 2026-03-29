---
name: reddit-monitor
description: >
  Use this skill when searching Reddit for recent posts, monitoring community discussions,
  finding engagement opportunities, or running the forum monitoring workflow. Triggers on
  phrases like "search Reddit for", "check Reddit for", "find Reddit posts about",
  "monitor Reddit", or when the forum monitoring scheduled task runs.
metadata:
  version: "0.1.0"
---

# Reddit Monitor

Use the `search_reddit` tool (provided by the reddit-monitor MCP server) to find recent Reddit posts matching keywords.

## Tool: search_reddit

**Parameters:**
- `keywords` (required): Array of search terms. Use specific, targeted phrases for best results.
- `days_back` (optional): How far back to look. Default 7.
- `limit_per_keyword` (optional): Max posts per keyword. Default 25.

**Returns:** An array of posts, each with title, subreddit, URL, score, comment count, body, and top 5 comments.

## Keyword Strategy

Use specific, intent-driven phrases that reflect what someone would write when they're stuck:

- `"certbot renewal failed"` — people hitting errors
- `"lets encrypt automation"` — people setting up ACME workflows
- `"acme.sh"` — direct tool mention
- `"ssl certificate expired"` — people in trouble
- `"certificate renewal nginx"` / `"certbot apache"` — stack-specific pain
- `"cert-manager kubernetes"` — cloud-native cert automation

Avoid overly broad terms like `"ssl"` or `"https"` — they produce noise.

## Evaluating Opportunities

For each post, assess:

1. **Is the question unanswered or poorly answered?** Check `num_comments` and the quality of `top_comments`. A post with 0–2 comments and no accepted solution is a prime opportunity.
2. **Is there a real problem?** Posts describing a specific failure, frustration, or workflow gap are better than vague questions.
3. **Is certkit or the blog content directly relevant?** Only flag posts where there's a genuine, natural fit — not every SSL post needs a certkit mention.
4. **Is the post recent enough to matter?** Posts older than 5 days may have moved on. Prioritize posts from the last 2–3 days.

## Drafting Responses

When drafting a Reddit reply:

- Lead with the actual answer to their question — be genuinely helpful first.
- Reference certkit or blog content only where it's a natural next step, not as the opening line.
- Match the tone of the subreddit. r/homelab is casual. r/devops is professional. r/sysadmin is direct.
- Keep it concise. Reddit rewards brevity.
- Never sound like marketing. If the connection to certkit feels forced, skip it.

## Rate Limits

The server inserts 1-second delays between keyword searches and 600ms delays before fetching comments. For large keyword lists (10+), expect the tool to take 30–60 seconds to complete.
