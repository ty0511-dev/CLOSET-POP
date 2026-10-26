import { SITE_DESCRIPTION, SITE_TITLE, SITE_URL } from "../site";

export async function GET() {
  const now = new Date().toUTCString();

  const rssFeed = `<?xml version="1.0" encoding="UTF-8" ?>
<rss version="2.0">
<channel>
  <title>${SITE_TITLE}</title>
  <description>${SITE_DESCRIPTION}</description>
  <link>${SITE_URL}</link>
  <language>ko</language>
  <lastBuildDate>${now}</lastBuildDate>
  <item>
    <title>${SITE_TITLE}</title>
    <description>${SITE_DESCRIPTION}</description>
    <link>${SITE_URL}</link>
    <pubDate>${now}</pubDate>
    <guid isPermaLink="true">${SITE_URL}</guid>
  </item>
</channel>
</rss>`;

  return new Response(rssFeed, {
    headers: { "content-type": "application/rss+xml; charset=utf-8" },
  });
}
