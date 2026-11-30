// 네이버 블로그 '책읽기' 카테고리 -> data/books.json  (의존성 없음, Node 18+)
// - 연도 하위 카테고리(2026년, 2025년 …)별로 글을 모읍니다.
// - books.json 에 이미 있는 항목의 note(한 줄 감상)는 손으로 다듬은 값으로 보고 덮어쓰지 않습니다.
// - 새 글은 본문 마지막 문장들로 note 를 자동으로 채웁니다(나중에 직접 고치면 유지됨).
import { readFile, writeFile } from "node:fs/promises";

const BLOG = process.env.NAVER_BLOG || "sx0123";
const PARENT = process.env.NAVER_BOOK_CATEGORY || "책읽기";
const OUT = new URL("../data/books.json", import.meta.url);
const H = { "user-agent": "Mozilla/5.0", referer: `https://m.blog.naver.com/${BLOG}` };

const getJSON = async (url) => {
  const r = await fetch(url, { headers: H });
  if (!r.ok) throw new Error(`${r.status} ${url}`);
  return r.json();
};
const decode = (s) =>
  s.replace(/&nbsp;/g, " ").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"')
   .replace(/&#39;/g, "'").replace(/&#x27;/g, "'").replace(/&amp;/g, "&").replace(/​/g, "").trim();

async function postText(logNo) {
  const r = await fetch(`https://blog.naver.com/PostView.naver?blogId=${BLOG}&logNo=${logNo}&redirect=Dlog&widgetTypeCall=true`, { headers: H });
  const html = await r.text();
  const body = html.slice(Math.max(0, html.indexOf("se-main-container"))).split("post_footer_contents")[0];
  return [...body.matchAll(/<p class="se-text-paragraph[^>]*>([\s\S]*?)<\/p>/g)]
    .map(([, p]) => decode(p.replace(/<[^>]+>/g, ""))).filter(Boolean);
}

const META = { 제목: "title", 지은이: "author", 저자: "author", 옮긴이: "translator", 출판사: "publisher", "독서 기간": "period", 독서기간: "period" };

function parse(item, lines) {
  const raw = decode(item.titleWithInspectMessage);
  const book = {};
  for (const l of lines.slice(0, 10)) {
    const m = l.match(/^(제목|지은이|저자|옮긴이|출판사|독서 ?기간)\s*[:：]\s*(.+)$/);
    if (m) book[META[m[1]]] = m[2].trim();
  }
  // 본문에 메타가 없으면 글 제목 "책 제목: 저자 (역자 옮김)" 에서 추출
  const [t, ...rest] = raw.split(/:\s*/);
  const tail = rest.join(": ");
  book.title ||= t.trim();
  if (!book.author && tail) book.author = tail.replace(/\(.*?옮김\)|\(\d+회\)|\|.*$|지음/g, "").replace(/\s+/g, " ").trim();
  const tr = tail.match(/\(([^)]+?)\s*옮김\)|\|\s*([^|]+?)\s*옮김/);
  if (tr) book.translator ||= (tr[1] || tr[2]).trim();
  const reread = raw.match(/\((\d+)회\)/);
  if (reread) book.reread = Number(reread[1]);
  const prose = lines.filter((l) => !/^(제목|지은이|저자|옮긴이|출판사|독서 ?기간)\s*[:：]/.test(l));
  const tailText = prose.slice(-3).join(" ").replace(/\s+/g, " ");
  book.note = tailText.length > 140 ? "…" + tailText.slice(-140) : tailText;
  return book;
}

let prev = { books: [] };
try { prev = JSON.parse(await readFile(OUT, "utf8")); } catch {}
const prevBy = new Map(prev.books.map((b) => [b.logNo, b]));

const cats = (await getJSON(`https://m.blog.naver.com/api/blogs/${BLOG}/category-list`)).result.mylogCategoryList;
const parent = cats.find((c) => c.categoryName.trim() === PARENT);
if (!parent) throw new Error(`카테고리 '${PARENT}'를 찾지 못했습니다`);
const years = cats.filter((c) => c.parentCategoryNo === parent.categoryNo && /\d{4}/.test(c.categoryName));

const books = [];
for (const y of years) {
  const year = Number(y.categoryName.match(/\d{4}/)[0]);
  for (let page = 1; ; page++) {
    const { items = [] } = (await getJSON(`https://m.blog.naver.com/api/blogs/${BLOG}/post-list?categoryNo=${y.categoryNo}&itemCount=30&page=${page}`)).result;
    for (const it of items) {
      const logNo = String(it.logNo);
      const old = prevBy.get(logNo);
      const fresh = old ? {} : parse(it, await postText(logNo));
      books.push({
        logNo, year,
        ...fresh, ...old,
        date: new Date(it.addDate).toISOString(),
        link: `https://blog.naver.com/${BLOG}/${logNo}`,
        thumbnail: it.thumbnailUrl ? `${it.thumbnailUrl.split("?")[0]}?type=w400` : null,
      });
    }
    if (items.length < 30) break;
  }
}
books.sort((a, b) => b.date.localeCompare(a.date));
if (!books.length) throw new Error("책 글을 찾지 못했습니다");

await writeFile(OUT, JSON.stringify({ updated: new Date().toISOString(), source: `https://blog.naver.com/${BLOG}`, books }, null, 2) + "\n");
console.log(`saved ${books.length} books (${books.filter((b) => !prevBy.has(b.logNo)).length} new)`);
