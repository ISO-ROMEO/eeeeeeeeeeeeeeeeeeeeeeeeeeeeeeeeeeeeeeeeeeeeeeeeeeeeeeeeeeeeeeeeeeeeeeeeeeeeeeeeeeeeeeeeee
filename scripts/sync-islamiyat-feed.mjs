import fs from 'node:fs';
import path from 'node:path';

/**
 * Fetches live videos from all 35 verified official Islamic YouTube Atom RSS feeds
 * (100% free, zero API key required) and writes public/data/islamiyat-feed.json
 * so static hosts (GitHub Pages) and Android/iOS APK builds always show real videos
 * even without a local Express server.
 */

const VERIFIED_CHANNELS = [
  { id: 'UCGQbOgvYf1sYCm4eIRCis5A', name: 'الشيخ زين خير الله', defaultCategory: 'zain' },
  { id: 'UC91r0dk-tkV_1S7NrE-W7aw', name: 'د. هشام عصمت', defaultCategory: 'hesham' },
  { id: 'UCWjCSGhmSGu0VLf2mPFS0Kg', name: 'الشيخ د. عثمان الخميس', defaultCategory: 'fatwa' },
  { id: 'UC_FFy2YxiElNMba-t-6VwTA', name: 'الشيخ أمجد سمير', defaultCategory: 'lessons' },
  { id: 'UC7AbKZa30XPMInZIsViiBOQ', name: 'الشيخ أحمد السيد', defaultCategory: 'lessons' },
  { id: 'UCch6Y4YgssEzMa4Q5zw4xjw', name: 'الشيخ سمير مصطفى', defaultCategory: 'lessons' },
  { id: 'UCDsTgzLxgYrlj_RoDVQrheQ', name: 'م. علاء حامد', defaultCategory: 'lessons' },
  { id: 'UCASAOTD6fMPEg8jmO4nPblQ', name: 'الشيخ سعيد الكملي', defaultCategory: 'lessons' },
  { id: 'UCqkx1-ja55sqH0xQeSB7kzA', name: 'الشيخ عبد الرزاق البدر', defaultCategory: 'lessons' },
  { id: 'UC2hgUdruvEzm4-sxTWrP2zg', name: 'د. عبد الرحمن ذاكر الهاشمي', defaultCategory: 'lessons' },
  { id: 'UCKUOmGXE9Ytlc2EzpGqimtw', name: 'د. عمر عبد الكافي', defaultCategory: 'lessons' },
  { id: 'UCijSEIUA72pyzSNOf_lx5ng', name: 'الشيخ محمد متولي الشعراوي', defaultCategory: 'tafseer' },
  { id: 'UCET_yD8OFwj8m4DptN1bMsQ', name: 'د. فاضل السامرائي (لمسات بيانية)', defaultCategory: 'tafseer' },
  { id: 'UC7naRnmAOTwDPu738W2SljQ', name: 'د. محمد راتب النابلسي', defaultCategory: 'tafseer' },
  { id: 'UCKtLDrh3IgxwcZtxiTvOQAA', name: 'د. أيمن رشدي سويد', defaultCategory: 'tafseer' },
  { id: 'UCKDK5qGWUJ1X1zSy-CO7mMw', name: 'الشيخ سعد العتيق', defaultCategory: 'khutab' },
  { id: 'UCfpli4VHoS12syPkPxHl7XA', name: 'الشيخ صالح المغامسي', defaultCategory: 'khutab' },
  { id: 'UCah56qawts736uNxZA3inLQ', name: 'الشيخ أحمد عامر', defaultCategory: 'seerah' },
  { id: 'UCpPZKwayH_pWPF20Ls0hgVw', name: 'الشيخ نبيل العوضي', defaultCategory: 'seerah' },
  { id: 'UCXUvEserWrkCnt1D3jPEfFg', name: 'الشيخ بدر المشاري', defaultCategory: 'khutab' },
  { id: 'UCPuLTQ4ftEgpxfdSlN3Guhg', name: 'د. حازم شومان', defaultCategory: 'khutab' },
  { id: 'UCwttCEi9Fq1DgTd5Anil6rQ', name: 'مصطفى حسني', defaultCategory: 'lessons' },
  { id: 'UCahYlNszeMy_PHffYvgAOHg', name: 'د. إياد قنيبي', defaultCategory: 'lessons' },
  { id: 'UCkL2vNPCvXU1niLe7KhKFXg', name: 'الشيخ مصطفى العدوي', defaultCategory: 'fatwa' },
  { id: 'UCLrj2x8j1akKb6HdCbrk8pg', name: 'مؤسسة وعي (د. نايف نهار)', defaultCategory: 'podcast' },
  { id: 'UC2qcjzOEX3lxE73cyroWdiw', name: 'بودكاست وعي', defaultCategory: 'podcast' },
  { id: 'UC7mCgzz-LYRt-a3mCvUbccg', name: 'بودكاست بدون ورق', defaultCategory: 'podcast' },
  { id: 'UC5Tdzct1NlgjX1CsmnGuWGg', name: 'ياسر الحزيمي', defaultCategory: 'podcast' },
  { id: 'UCmMcOjsVehVlEOteyrhjI2Q', name: 'الشيخ مشاري راشد العفاسي', defaultCategory: 'recitations' },
  { id: 'UCfimgqx1TcWuLkgcrm2Rkdw', name: 'الشيخ ماهر المعيقلي', defaultCategory: 'recitations' },
  { id: 'UCHk_JjLaI5jBoLzkmQgVYIA', name: 'الشيخ منصور السالمي', defaultCategory: 'recitations' },
  { id: 'UCqZSw3NuqHGfe7p7TvSubvQ', name: 'تلاوات د. ياسر الدوسري', defaultCategory: 'recitations' },
  { id: 'UCeH0M5ZjsNE1BDBs-AeH4sA', name: 'إسلام ويب', defaultCategory: 'fatwa' },
  { id: 'UCOll3M-P7oKs5cSrQ9ytt6g', name: 'قناة زاد الفضائية', defaultCategory: 'fatwa' },
  { id: 'UC_Ds7nedV3NqYf0zhpYti4A', name: 'أحمد الشقيري', defaultCategory: 'podcast' },
];

const CHANNEL_DEFAULT_CATEGORY = new Map(VERIFIED_CHANNELS.map((c) => [c.id, c.defaultCategory]));

const BLOCKED_CONTENT_REGEX =
  /\b(gameplay|minecraft|fortnite|pubg|valorant|naruto|anime|official\s+music\s+video|remix|tiktok\s+dance|casino|betting|poker|lottery|premiere\s+league|champions\s+league|transfer\s+news|goals?\s+and\s+highlights|movie\s+trailer|official\s+trailer|prank)\b|مهرجان\s+شعبي|اغنية\s+جديدة|أغنية\s+جديدة|رقص\s+شرقي|فيلم\s+كامل|مسلسل\s+كامل|ملخص\s+مباراة|أهداف\s+المباراة|مراهنات|قمار|أنمي|ببجي|ماين\s*كرافت/i;

function decodeXmlEntities(raw) {
  return raw
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&#(\d+);/g, (_m, n) => {
      const code = Number(n);
      return Number.isFinite(code) && code > 0 && code < 0x110000 ? String.fromCodePoint(code) : '';
    })
    .replace(/&#x([0-9a-fA-F]+);/g, (_m, hex) => {
      const code = parseInt(hex, 16);
      return Number.isFinite(code) && code > 0 && code < 0x110000 ? String.fromCodePoint(code) : '';
    })
    .trim();
}

function classifyIslamicVideo(channelId, title, description, isShort) {
  const cats = new Set();
  const def = CHANNEL_DEFAULT_CATEGORY.get(channelId);
  if (def) cats.add(def);
  if (channelId === 'UCGQbOgvYf1sYCm4eIRCis5A') cats.add('zain');
  if (channelId === 'UC91r0dk-tkV_1S7NrE-W7aw') {
    cats.add('hesham');
    cats.add('seerah');
  }
  if (isShort) cats.add('shorts');

  const text = `${title} ${description.slice(0, 300)}`.toLowerCase();
  if (/خطبة|خطب\s+الجمعة|الجمعة|منبر|khutbah/i.test(text)) cats.add('khutab');
  if (/تفسير|تدبر|سورة|القرآن\s+الكريم|تجويد|قرآن|مخارج\s+الحروف/i.test(text)) cats.add('tafseer');
  if (/السيرة|النبي|صلى\s+الله\s+عليه\s+وسلم|الصحابة|غزوة|الرسول|الهجرة/i.test(text)) cats.add('seerah');
  if (/فتوى|فتاوى|سؤال|حكم\s+شرعي|ما\s+حكم|هل\s+يجوز|أحكام|استفتاء|فقه/i.test(text)) cats.add('fatwa');
  if (/تلاوة|تلاوات|قراءة\s+خاشعة|مصحف|بصوت\s+الشيخ|سورة\s+.{2,20}(مشاري|ماهر|ياسر|منصور|فريد)/i.test(text)) {
    cats.add('recitations');
  }
  if (/بودكاست|بدون\s+ورق|وعي|حوار|لقاء|podcast/i.test(text)) cats.add('podcast');
  if (/درس|محاضرة|دروس|سلسلة|شرح|العقيدة|مقارنة\s+أديان|شبهات|مناظرة|الرد\s+على|رقائق|موعظة/i.test(text)) {
    cats.add('lessons');
  }
  return Array.from(cats);
}

function parseYouTubeAtomFeed(xml, fallbackChannelId) {
  const entries = [];
  const entryRe = /<entry>([\s\S]*?)<\/entry>/gi;
  let match;
  while ((match = entryRe.exec(xml)) !== null) {
    const block = match[1];
    const videoId = (block.match(/<yt:videoId>([^<]+)<\/yt:videoId>/i)?.[1] || '').trim();
    if (!/^[A-Za-z0-9_-]{6,20}$/.test(videoId)) continue;

    const channelId = (block.match(/<yt:channelId>([^<]+)<\/yt:channelId>/i)?.[1] || fallbackChannelId).trim();
    const title = decodeXmlEntities(block.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] || '');
    if (!title.trim()) continue;

    const author = decodeXmlEntities(block.match(/<author>[\s\S]*?<name[^>]*>([\s\S]*?)<\/name>/i)?.[1] || '');
    const description = decodeXmlEntities(
      block.match(/<media:description[^>]*>([\s\S]*?)<\/media:description>/i)?.[1] || ''
    ).slice(0, 600);
    if (BLOCKED_CONTENT_REGEX.test(`${title} ${description.slice(0, 400)}`)) continue;

    const publishedAt = (block.match(/<published>([^<]+)<\/published>/i)?.[1] || '').trim();
    const updatedAt = (block.match(/<updated>([^<]+)<\/updated>/i)?.[1] || publishedAt).trim();
    const watchUrl = (
      block.match(/<link[^>]+rel="alternate"[^>]+href="([^"]+)"/i)?.[1] ||
      `https://www.youtube.com/watch?v=${videoId}`
    ).trim();
    const views = Number(block.match(/<media:statistics[^>]+views="(\d+)"/i)?.[1] || 0);
    const isShort =
      /\/shorts\//i.test(watchUrl) ||
      /#shorts?\b|#شورتس\b|مقطع\s+قصير/i.test(`${title} ${description.slice(0, 200)}`);

    const categories = classifyIslamicVideo(channelId, title, description, isShort);
    const category = categories.find((c) => c !== 'shorts') || CHANNEL_DEFAULT_CATEGORY.get(channelId) || 'lessons';

    entries.push({
      videoId,
      channelId,
      author,
      title,
      description,
      publishedAt,
      updatedAt,
      thumbnailUrl: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
      watchUrl: `https://www.youtube.com/watch?v=${videoId}`,
      views,
      isShort,
      category,
      categories,
    });
  }
  return entries;
}

async function fetchChannelRss(channel) {
  const url = `https://www.youtube.com/feeds/videos.xml?channel_id=${encodeURIComponent(channel.id)}`;
  try {
    const resp = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; IslamiyatFeedSync/1.0)',
        Accept: 'application/atom+xml, application/xml, text/xml',
      },
      signal: AbortSignal.timeout(10000),
    });
    if (!resp.ok) {
      console.warn(`  [SKIP] ${channel.name} (${resp.status})`);
      return [];
    }
    const xml = await resp.text();
    const items = parseYouTubeAtomFeed(xml, channel.id);
    console.log(`  [OK]   ${channel.name}: ${items.length} videos`);
    return items;
  } catch (err) {
    console.warn(`  [ERR]  ${channel.name}: ${err?.message || err}`);
    return [];
  }
}

async function main() {
  console.log(`Syncing ${VERIFIED_CHANNELS.length} verified Islamic YouTube RSS feeds...`);
  const results = [];
  const batchSize = 5;
  for (let i = 0; i < VERIFIED_CHANNELS.length; i += batchSize) {
    const slice = VERIFIED_CHANNELS.slice(i, i + batchSize);
    const batch = await Promise.all(slice.map(fetchChannelRss));
    results.push(...batch.flat());
  }

  const byId = new Map();
  for (const item of results) {
    if (!byId.has(item.videoId)) {
      byId.set(item.videoId, item);
    }
  }

  const videos = Array.from(byId.values())
    .sort((a, b) => (Date.parse(b.publishedAt || '') || 0) - (Date.parse(a.publishedAt || '') || 0))
    .slice(0, 600);

  if (videos.length === 0) {
    console.warn('No videos fetched; keeping existing snapshot untouched if present.');
    process.exit(0);
  }

  const outDir = path.resolve(process.cwd(), 'public', 'data');
  fs.mkdirSync(outDir, { recursive: true });
  const outPath = path.join(outDir, 'islamiyat-feed.json');
  const payload = {
    videos,
    syncedAt: new Date().toISOString(),
    totalChannels: VERIFIED_CHANNELS.length,
    source: 'rss',
  };
  fs.writeFileSync(outPath, JSON.stringify(payload), 'utf8');
  console.log(`Saved ${videos.length} real Islamic videos to public/data/islamiyat-feed.json`);
}

main().catch((err) => {
  console.error('sync-islamiyat-feed failed:', err);
  process.exit(0);
});
