// 見ているページから、タイトル・URL・本文を取り出す。
// browser.scripting.executeScript でページの中で実行されるので、この関数の外のものは使えない。
function extractPage() {
  const clean = (s) => (s || "").replace(/\u00a0/g, " ").replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
  const selection = clean(String(getSelection()));

  // 本文らしい部分：note の本文、なければ記事・main などのうちいちばん長いもの、それも短ければページ全体
  const candidates = [".note-common-styles__textnote-body", "article", "main", "[itemprop=articleBody]", ".entry-content", ".entry-body", ".post-content", ".article-body"];
  let root = null, best = 0;
  for (const sel of candidates) {
    for (const el of document.querySelectorAll(sel)) {
      const n = el.innerText.trim().length;
      if (sel === candidates[0] && n) { root = el; best = Infinity; break; }
      if (n > best) { root = el; best = n; }
    }
    if (best === Infinity) break;
  }
  if (!root || best < 200) root = document.body;

  // 見出し・箇条書き・引用・区切り線を Markdown にして、段落ごとに並べる
  const md = (el) => {
    const out = [];
    for (const n of el.children) {
      const tag = n.tagName;
      if (/^(SCRIPT|STYLE|NAV|ASIDE|HEADER|FOOTER|BUTTON|FORM|NOSCRIPT|SVG|TEXTAREA|TEMPLATE|IFRAME)$/.test(tag)) continue;
      if (!n.getClientRects().length) continue; // 画面に出ていない部品は飛ばす
      const t = clean(n.innerText);
      if (tag === "HR") { out.push("---"); continue; }
      if (!t) continue;
      if (/^H[1-6]$/.test(tag)) out.push("## " + t.replace(/\n+/g, " "));
      else if (tag === "UL" || tag === "OL") out.push([...n.querySelectorAll(":scope > li")].map((li, i) => (tag === "OL" ? `${i + 1}. ` : "- ") + clean(li.innerText).replace(/\n+/g, " ")).join("\n"));
      else if (tag === "BLOCKQUOTE") out.push(t.split("\n").map((l) => "> " + l).join("\n"));
      else if (tag === "PRE") out.push("```\n" + n.innerText.replace(/\n+$/, "") + "\n```");
      else if (tag === "FIGURE") { const c = n.querySelector("figcaption"); if (!n.querySelector("img")) out.push(t); else if (c && clean(c.innerText)) out.push("（図）" + clean(c.innerText)); }
      else if (tag === "DIV" || tag === "SECTION") { const inner = md(n); out.push(inner || t); }
      else out.push(t);
    }
    return out.filter(Boolean).join("\n\n");
  };
  const body = selection || md(root) || clean(root.innerText);

  const meta = (q) => document.querySelector(q)?.content?.trim() || "";
  const title = meta('meta[property="og:title"]') || document.title;
  let author = meta('meta[name="author"]');
  if (!author && /(^|\.)note\.com$/.test(location.hostname)) author = (document.title.match(/｜([^｜]+)$/) || [])[1]?.trim() || ""; // note は「記事名｜著者名」
  const published = document.querySelector("time[datetime]")?.getAttribute("datetime") || meta('meta[property="article:published_time"]');
  return { title: title.trim(), url: location.href, body, author, published, selected: !!selection };
}
