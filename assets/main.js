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
      const order = ["Review", "Study", "Project", "Troubleshooting", "Experiment", "etc"].filter((t) => counts[t]);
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
    window.buildToc?.();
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
    window.buildToc?.();
  } catch (e) {
    box.append(el("div", { class: "card empty" }, "독서 기록을 불러오지 못했습니다. ", el("a", { href: "https://blog.naver.com/sx0123" }, "블로그에서 보기 →")));
  }
});

// etc.: data/etc.json 을 연도별로 렌더링 (Release / Business / Education …)
document.querySelectorAll("[data-etc]").forEach(async (box) => {
  try {
    const res = await fetch("data/etc.json", { cache: "no-cache" });
    if (!res.ok) throw new Error(res.status);
    const items = (await res.json()).items.slice().sort((a, b) => b.date.localeCompare(a.date));
    const types = [...new Set(items.map((x) => x.type))];
    const byYear = items.reduce((m, x) => ((m[x.date.slice(0, 4)] ||= []).push(x), m), {});
    const years = Object.keys(byYear).sort((a, b) => b - a);
    const fmt = (d) => d.replaceAll("-", ".");

    if (types.length > 1) {
      // 종류가 2개 이상이 되면 필터 표시
      const bar = el("div", { class: "filters", role: "group", "aria-label": "종류 필터" });
      const mk = (label, type) => {
        const b = el("button", { type: "button", "aria-pressed": String(!type) }, label);
        b.onclick = () => {
          bar.querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
          box.querySelectorAll(".etc-item").forEach((c) => (c.hidden = !!type && c.dataset.type !== type));
          box.querySelectorAll(".year").forEach((s) => (s.hidden = ![...s.querySelectorAll(".etc-item")].some((c) => !c.hidden)));
        };
        return b;
      };
      bar.append(mk("전체", null), ...types.map((t) => mk(t, t)));
      box.append(bar);
    }

    for (const y of years) {
      const list = el("div", { class: "etc-list" }, ...byYear[y].map((x) =>
        el("article", { class: "card etc-item", "data-type": x.type },
          x.image ? el("img", { class: "etc-cover", src: x.image, alt: `${x.title.split(" - ").pop()} 커버`, loading: "lazy" }) : null,
          el("div", { class: "etc-body" },
            el("div", { class: "meta" }, el("span", { class: "tag" }, x.type), el("time", { datetime: x.date }, fmt(x.date))),
            el("h3", {}, x.title),
            x.subtitle ? el("p", { class: "by" }, x.subtitle) : null,
            x.note ? el("p", { class: "note" }, x.note) : null,
            x.links?.length ? el("div", { class: "etc-links" }, ...x.links.map((l) =>
              el("a", { href: l.url, target: "_blank", rel: "noopener" }, l.label))) : null))));
      box.append(el("section", { class: "year", id: `y${y}` }, el("h2", {}, y), list));
    }
    window.buildToc?.();
  } catch (e) {
    box.append(el("div", { class: "card empty" }, "기록을 불러오지 못했습니다."));
  }
});


// ---------------------------------------------------------------
// 오른쪽 섹션 바로가기 (모든 페이지 공통)
//  - 번호 섹션(.sec-head), 연도 섹션(.year), 없으면 태그 필터 버튼으로 구성
// ---------------------------------------------------------------
window.buildToc = function buildToc() {
  document.querySelector(".toc")?.remove();
  const slug = (t) => t.toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9가-힣]+/g, "-").replace(/^-|-$/g, "");
  const items = [];
  document.querySelectorAll(".sec-head").forEach((h) => {
    const sec = h.closest("section");
    const label = h.querySelector("h2").textContent.trim();
    if (!sec.id) sec.id = slug(label);
    items.push({ no: h.querySelector(".sec-no")?.textContent.trim() || "", label, target: sec });
  });
  document.querySelectorAll("section.year").forEach((sec) => {
    if (sec.hidden) return;
    items.push({ no: "", label: sec.querySelector("h2").firstChild.textContent.trim(), target: sec });
  });
  if (!items.length) {
    // Tech Blog: 섹션 대신 태그 필터로 바로가기
    document.querySelectorAll(".filters button").forEach((b) =>
      items.push({ no: "", label: b.firstChild.textContent.trim(), button: b }));
  }
  if (items.length < 2) return;

  const list = el("ol", { class: "toc-list" });
  const links = items.map((it) => {
    const a = el("a", { href: it.target ? `#${it.target.id}` : "#" },
      it.no ? el("span", { class: "toc-no" }, it.no) : el("span", { class: "toc-dot", "aria-hidden": "true" }),
      el("span", { class: "toc-label" }, it.label));
    a.addEventListener("click", (e) => {
      e.preventDefault();
      nav.classList.remove("open");
      if (it.button) {
        it.button.click();
        links.forEach((x) => x.classList.toggle("active", x === a));
        (document.querySelector(".filters") || document.body).scrollIntoView({ behavior: "smooth", block: "start" });
        return;
      }
      it.target.scrollIntoView({ behavior: "smooth", block: "start" });
      history.replaceState(null, "", `#${it.target.id}`);
    });
    list.append(el("li", {}, a));
    return a;
  });
  const top = el("a", { href: "#", class: "toc-top", "aria-label": "맨 위로" }, "↑");
  top.addEventListener("click", (e) => { e.preventDefault(); nav.classList.remove("open"); window.scrollTo({ top: 0, behavior: "smooth" }); });
  const toggle = el("button", { type: "button", class: "toc-toggle", "aria-label": "섹션 목록 열기" }, "☰");
  toggle.addEventListener("click", () => nav.classList.toggle("open"));
  const nav = el("nav", { class: "toc", "aria-label": "섹션 바로가기" }, toggle, el("div", { class: "toc-panel" }, list, top));
  document.body.append(nav);

  // 현재 보고 있는 섹션 강조
  const targets = items.filter((it) => it.target);
  if (targets.length) {
    if (items[0].button) links[0].classList.add("active");
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (!en.isIntersecting) return;
        const idx = targets.findIndex((it) => it.target === en.target);
        links.forEach((a, i) => a.classList.toggle("active", i === idx));
      });
    }, { rootMargin: "-35% 0px -60% 0px" });
    targets.forEach((it) => io.observe(it.target));
  } else {
    links[0].classList.add("active");
  }
};
window.buildToc();
