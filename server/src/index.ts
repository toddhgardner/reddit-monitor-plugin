import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';

const USER_AGENT = 'reddit-monitor:v1.0 (community monitoring tool)';
const REDDIT_BASE = 'https://www.reddit.com';

interface RedditPost {
  id: string;
  title: string;
  subreddit: string;
  url: string;
  permalink: string;
  score: number;
  num_comments: number;
  created_utc: number;
  selftext: string;
  author: string;
  is_self: boolean;
}

interface RedditComment {
  author: string;
  body: string;
  score: number;
}

async function fetchJson(url: string): Promise<any> {
  const response = await fetch(url, {
    headers: {
      'User-Agent': USER_AGENT,
      'Accept': 'application/json',
    },
  });

  if (!response.ok) {
    throw new Error(`HTTP ${response.status} fetching: ${url}`);
  }

  return response.json();
}

function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function searchReddit(keyword: string, daysBack: number, limit: number): Promise<RedditPost[]> {
  const cutoff = Math.floor(Date.now() / 1000) - daysBack * 86400;
  const url = `${REDDIT_BASE}/search.json?q=${encodeURIComponent(keyword)}&sort=new&t=month&limit=${limit}&type=link`;

  const data = await fetchJson(url);
  const posts: RedditPost[] = [];

  for (const child of data?.data?.children ?? []) {
    const post = child.data as RedditPost;
    if (post.created_utc >= cutoff) {
      posts.push(post);
    }
  }

  return posts;
}

async function fetchTopComments(subreddit: string, postId: string): Promise<RedditComment[]> {
  const url = `${REDDIT_BASE}/r/${subreddit}/comments/${postId}.json?limit=10&depth=1`;

  try {
    const data = await fetchJson(url);
    const comments: RedditComment[] = [];

    for (const child of data?.[1]?.data?.children ?? []) {
      const d = child.data;
      if (child.kind === 't1' && d?.body && d.body !== '[deleted]' && d.body !== '[removed]') {
        comments.push({
          author: d.author ?? '[unknown]',
          body: (d.body as string).slice(0, 600),
          score: d.score ?? 0,
        });
      }
    }

    return comments.slice(0, 5);
  } catch {
    return [];
  }
}

const server = new Server(
  { name: 'reddit-monitor', version: '1.0.0' },
  { capabilities: { tools: {} } }
);

server.setRequestHandler(ListToolsRequestSchema, async () => ({
  tools: [
    {
      name: 'search_reddit',
      description:
        'Search Reddit for recent posts matching one or more keywords. Returns posts with title, body, metadata, and top comments. Searches across all subreddits.',
      inputSchema: {
        type: 'object',
        properties: {
          keywords: {
            type: 'array',
            items: { type: 'string' },
            description:
              'One or more search terms (e.g. ["certbot renewal", "acme.sh wildcard", "lets encrypt automation"])',
          },
          days_back: {
            type: 'number',
            description: 'How many days back to search. Default: 7.',
            default: 7,
          },
          limit_per_keyword: {
            type: 'number',
            description: 'Max posts to return per keyword. Default: 25.',
            default: 25,
          },
        },
        required: ['keywords'],
      },
    },
  ],
}));

server.setRequestHandler(CallToolRequestSchema, async (request) => {
  if (request.params.name !== 'search_reddit') {
    throw new Error(`Unknown tool: ${request.params.name}`);
  }

  const {
    keywords,
    days_back = 7,
    limit_per_keyword = 25,
  } = request.params.arguments as {
    keywords: string[];
    days_back?: number;
    limit_per_keyword?: number;
  };

  const seenIds = new Set<string>();
  const results: Array<{
    matched_keyword: string;
    id: string;
    title: string;
    subreddit: string;
    url: string;
    score: number;
    num_comments: number;
    created_at: string;
    body: string;
    top_comments: Array<{ author: string; body: string; score: number }>;
  }> = [];

  for (const keyword of keywords) {
    try {
      await sleep(1000); // Respect Reddit rate limits

      const posts = await searchReddit(keyword, days_back, limit_per_keyword);

      for (const post of posts) {
        if (seenIds.has(post.id)) continue;
        seenIds.add(post.id);

        let comments: RedditComment[] = [];
        if (post.num_comments > 0) {
          await sleep(600);
          comments = await fetchTopComments(post.subreddit, post.id);
        }

        results.push({
          matched_keyword: keyword,
          id: post.id,
          title: post.title,
          subreddit: `r/${post.subreddit}`,
          url: `https://reddit.com${post.permalink}`,
          score: post.score,
          num_comments: post.num_comments,
          created_at: new Date(post.created_utc * 1000).toISOString(),
          body: post.is_self ? (post.selftext ?? '').slice(0, 2000) : '',
          top_comments: comments,
        });
      }
    } catch (err) {
      console.error(`Error searching "${keyword}":`, err);
    }
  }

  return {
    content: [
      {
        type: 'text',
        text: JSON.stringify({ total: results.length, posts: results }, null, 2),
      },
    ],
  };
});

const transport = new StdioServerTransport();
await server.connect(transport);
