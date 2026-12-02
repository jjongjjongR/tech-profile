// Velog RSS -> data/posts.json  (의존성 없음, Node 18+)
// 사용: node scripts/fetch-velog.mjs  [VELOG_USER=lee_project]
import { writeFile, readFile, mkdir } from "node:fs/promises";

const USER = process.env.VELOG_USER || "lee_project";
const FEED = `https://v2.velog.io/rss/@${USER}`;
const OUT = new URL("../data/posts.json", import.meta.url);

// 제목 키워드 -> 태그 (Velog RSS에는 태그가 없어서 추론). 위에서부터 먼저 맞는 규칙 적용
const RULES = [
  ["Project", /^\s*프로젝트/],
  ["Troubleshooting", /트러블|OOM|에러|오류|디버깅|병목|해결기/i],
  ["Experiment", /실험|벤치마크|benchmark|비교|튜닝/i],
  ["etc", /출시|발표|뉴스|소식|후기/],
  ["Review", /논문|paper|리뷰|review|arxiv|Attention Is All|:\s*.+\?\s*$/i],
  ["Study", /개념|원리|딥다이브|study|공부|정리/i],
];
// data/tag-overrides.json: { "제목에 포함된 문구": "Review" } — 자동 추론이 틀릴 때 수동 지정
let overrides = {};
try { overrides = JSON.parse(await readFile(new URL("../data/tag-overrides.json", import.meta.url), "utf8")); } catch {}
const tagOf = (title) =>
  Object.entries(overrides).find(([k]) => title.includes(k))?.[1] ||
  (RULES.find(([, re]) => re.test(title)) || ["etc"])[0];  // 어디에도 안 맞으면 etc

const decode = (s) =>
  s.replace(/&nbsp;/g, " ").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
   .replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, "&");
const cdata = (s) => (s || "").replace(/^<!\[CDATA\[/, "").replace(/\]\]>$/, "").trim();
const pick = (xml, tag) => cdata((xml.match(new RegExp(`<${tag}>([\\s\\S]*?)</${tag}>`)) || [])[1]);

const res = await fetch(FEED, { headers: { "user-agent": "tech-profile-feed/1.0" } });
if (!res.ok) throw new Error(`RSS ${res.status}`);
const xml = await res.text();

const posts = [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].map(([, item]) => {
  const title = decode(pick(item, "title")).replace(/\s+/g, " ").trim();
  const html = pick(item, "description");
  const text = decode(html.replace(/<pre[\s\S]*?<\/pre>/g, " ").replace(/<[^>]+>/g, " "))
    .replace(/※[^\n]*?정리한 글입니다\./, "").replace(/\s+/g, " ").trim();
  return {
    title,
    link: pick(item, "link"),
    date: new Date(pick(item, "pubDate")).toISOString(),
    tag: tagOf(title),
    thumbnail: (html.match(/<img[^>]+src="([^"]+)"/) || [])[1] || null,
    excerpt: text.length > 180 ? text.slice(0, 180).trimEnd() + "…" : text,
  };
}).sort((a, b) => b.date.localeCompare(a.date));

if (!posts.length) throw new Error("피드에서 글을 찾지 못했습니다");
await mkdir(new URL("../data/", import.meta.url), { recursive: true });
await writeFile(OUT, JSON.stringify({ updated: new Date().toISOString(), user: USER, posts }, null, 2) + "\n");
console.log(`saved ${posts.length} posts`);
