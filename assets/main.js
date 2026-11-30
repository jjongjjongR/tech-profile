// 공통: 테마 토글 + 현재 탭 표시 + Velog 글 렌더링 (data/posts.json, Actions가 RSS로 갱신)
(() => {
  const root = document.documentElement;
  try { const t = localStorage.getItem("theme"); if (t) root.dataset.theme = t; } catch {}
  document.querySelector(".theme-btn")?.addEventListener("click", () => {
    const dark = root.dataset.theme ? root.dataset.theme === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
    root.dataset.theme = dark ? "light" : "dark";
    try { localStorage.setItem("theme", root.dataset.theme); } catch {}
  });
  const here = location.pathname.split("/").pop() || "index.html";
  document.querySelectorAll(".nav a").forEach((a) => {
    if (a.getAttribute("href") === here) a.setAttribute("aria-current", "page");
  });
  const y = document.getElementById("year"); if (y) y.textContent = new Date().getFullYear();
})();

const fmtDate = (iso) => new Date(iso).toLocaleDateString("ko-KR", { year: "numeric", month: "short", day: "numeric" });

function el(tag, attrs = {}, ...kids) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) if (v != null) k === "class" ? (n.className = v) : n.setAttribute(k, v);
  n.append(...kids.filter((k) => k != null));
  return n;
}

function postCard(p) {
  const img = p.thumbnail ? el("img", { src: p.thumbnail, alt: "", loading: "lazy" }) : null;
  return el("a", { class: "card post" + (img ? "" : " no-thumb"), href: p.link, target: "_blank", rel: "noopener" },
    el("div", {},
      el("div", { class: "meta" }, el("span", { class: "tag" }, "#" + p.tag), el("time", { datetime: p.date }, fmtDate(p.date))),
      el("h3", {}, p.title),
      el("p", {}, p.excerpt)),
    img);
}

async function loadPosts() {
  const res = await fetch("data/posts.json", { cache: "no-cache" });
  if (!res.ok) throw new Error(res.status);
  return res.json();
}

// <div data-posts data-limit="3" data-filters> 가 있으면 렌더링
document.querySelectorAll("[data-posts]").forEach(async (box) => {
  try {
    const { posts, updated } = await loadPosts();
    const limit = Number(box.dataset.limit) || Infinity;
    const list = el("div", { class: "posts" });
    const render = (tag) => {
      const items = posts.filter((p) => !tag || p.tag === tag).slice(0, limit);
      list.replaceChildren(...(items.length ? items.map(postCard) : [el("div", { class: "card empty" }, "이 태그의 글이 아직 없습니다.")]));
    };
    if ("filters" in box.dataset) {
      const counts = posts.reduce((m, p) => ((m[p.tag] = (m[p.tag] || 0) + 1), m), {});
      const order = ["Paper", "Project", "Troubleshooting", "Experiment", "Study", "etc"].filter((t) => counts[t]);
      const bar = el("div", { class: "filters", role: "group", "aria-label": "태그 필터" });
      const mk = (label, tag, n) => {
        const b = el("button", { type: "button", "aria-pressed": String(!tag) }, label, el("span", {}, String(n)));
        b.onclick = () => { bar.querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", String(x === b))); render(tag); };
        return b;
      };
      bar.append(mk("전체", null, posts.length), ...order.map((t) => mk("#" + t, t, counts[t])));
      box.append(bar);
    }
    box.append(list);
    render(null);
    const stamp = document.querySelector("[data-updated]");
    if (stamp && updated) stamp.textContent = fmtDate(updated);
  } catch (e) {
    box.append(el("div", { class: "card empty" }, "글을 불러오지 못했습니다. ", el("a", { href: "https://velog.io/@lee_project/posts" }, "Velog에서 보기 →")));
  }
});

// Books: data/books.json (네이버 블로그 '책읽기' 동기화) 을 연도별로 렌더링
document.querySelectorAll("[data-books]").forEach(async (box) => {
  try {
    const res = await fetch("data/books.json", { cache: "no-cache" });
    if (!res.ok) throw new Error(res.status);
    const { books } = await res.json();
    const byYear = books.reduce((m, b) => ((m[b.year] ||= []).push(b), m), {});
    const years = Object.keys(byYear).sort((a, b) => b - a);

    const jump = el("nav", { class: "year-nav", "aria-label": "연도 이동" },
      el("span", { class: "muted" }, `총 ${books.length}권`),
      ...years.map((y) => el("a", { href: `#y${y}` }, `${y}`, el("span", {}, String(byYear[y].length)))));
    box.append(jump);

    for (const y of years) {
      const grid = el("div", { class: "books" }, ...byYear[y].map((b) => {
        const by = [b.author, b.translator && `${b.translator} 옮김`].filter(Boolean).join(" · ");
        return el("a", { class: "card book", href: b.link, target: "_blank", rel: "noopener" },
          b.thumbnail ? el("img", { src: b.thumbnail, alt: "", loading: "lazy", referrerpolicy: "no-referrer-when-downgrade" }) : null,
          el("div", { class: "book-body" },
            el("h3", {}, b.title, b.reread ? el("span", { class: "tag reread" }, `${b.reread}회독`) : null),
            el("p", { class: "by" }, by),
            el("p", { class: "note" }, b.note),
            el("p", { class: "book-meta" }, b.period ? `${b.period}` : new Date(b.date).toLocaleDateString("ko-KR"), el("span", {}, "블로그 글 →"))));
      }));
      box.append(el("section", { id: `y${y}`, class: "year" },
        el("h2", {}, `${y}`, el("span", { class: "muted" }, ` · ${byYear[y].length}권`)), grid));
    }
  } catch (e) {
    box.append(el("div", { class: "card empty" }, "독서 기록을 불러오지 못했습니다. ", el("a", { href: "https://blog.naver.com/sx0123" }, "블로그에서 보기 →")));
  }
});
