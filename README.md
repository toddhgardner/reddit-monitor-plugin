# reddit-monitor

A Cowork plugin that searches Reddit for recent posts matching keywords, returning full post content and top comments so Claude can identify engagement opportunities and draft responses.

## Components

- **MCP Server** (`server/`): TypeScript server exposing a `search_reddit` tool that hits Reddit's JSON API.
- **Skill** (`skills/reddit-monitor/`): Teaches Claude keyword strategy, opportunity evaluation, and how to draft natural Reddit replies.

## Setup

No API credentials required. The server uses Reddit's public JSON endpoints with a well-formed User-Agent header.

On first use, the server will automatically run `npm install` to fetch its dependencies (requires Node.js 18+ and npm).

## Usage

Once installed, ask Claude:

- "Search Reddit for certbot renewal errors in the last 7 days"
- "Check Reddit for recent acme.sh questions"
- "Find Reddit posts about Let's Encrypt automation this week"

Or use as part of a scheduled forum monitoring workflow.

## Tool Reference

### `search_reddit`

| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| `keywords` | `string[]` | required | Search terms to look for |
| `days_back` | `number` | `7` | How far back to search |
| `limit_per_keyword` | `number` | `25` | Max posts per keyword |

Returns posts with: title, subreddit, URL, score, comment count, post body, and top 5 comments.

## Notes

- Searches all subreddits (not subreddit-specific)
- Deduplicates posts that match multiple keywords
- Respects Reddit's rate limits with built-in delays between requests
- No authentication required; read-only access only
