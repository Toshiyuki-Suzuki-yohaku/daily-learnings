// 偶然の1件：過去の記録をランダムに1件表示する（絞り込みに関係なく全件が対象）
(() => {
let bag = [], last = null;

// ハッシュタグの指定（空欄は全件）。この端末に保存する
const TAG_KEY = "randomTag";
try { $("rTag").value = localStorage.getItem(TAG_KEY) || ""; } catch {}
const wanted = () => $("rTag").value.normalize("NFKC").trim().replace(/^#+/, "").toLowerCase();
const pool = () => { const t = wanted(); return t ? entries.filter((e) => e.tags.some((x) => x.normalize("NFKC").toLowerCase() === t)) : entries; };

function asking(on) { $("rConfirm").hidden = !on; $("rMsg").textContent = ""; }

function pick() {
  const list = pool();
  bag = bag.filter((id) => list.some((e) => e.id === id));
  if (!bag.length) {
    // 全件をひと通り出すまで、同じ記録は出さない
    bag = list.map((e) => e.id);
    for (let i = bag.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [bag[i], bag[j]] = [bag[j], bag[i]]; }
    if (bag.length > 1 && bag[bag.length - 1] === last) bag.unshift(bag.pop());
  }
  last = bag.pop();
  return entries.find((e) => e.id === last);
}

// 英語表現は、暗記カードと同じく訳を隠して表示する（タップで開閉）
function paintLines(text) {
  $("rBody").innerHTML = `<div class="rLines">${text.split("\n").filter((l) => l.trim()).map((l) => {
    const i = l.indexOf("："), en = i < 0 ? l : l.slice(0, i), ja = i < 0 ? "" : l.slice(i + 1);
    return `<button type="button" class="line" data-ja="${esc(ja)}"><b>${esc(en)}</b><span>タップで訳を見る</span></button>`;
  }).join("")}<button type="button" id="rAll">訳を全部見る</button></div>`;
}

function paint() {
  const e = pick();
  asking(false);
  $("rTagClear").hidden = !wanted();
  $("rDel").hidden = !e;
  $("rJump").hidden = !e;
  const count = pool().length;
  $("rNext").hidden = count < 2;
  $("rCount").textContent = `対象 ${count} 件`;
  if (!e) { $("rMeta").innerHTML = ""; $("rTitle").textContent = entries.length ? "このタグの記録はありません" : "まだ記録がありません"; $("rBody").innerHTML = ""; $("rUrl").innerHTML = ""; return; }
  $("rMeta").innerHTML = `<span class="date">登録日 ${e.learned_on.replaceAll("-", "/")}</span><span class="cat">${esc(e.category)}</span>${e.tags.map((t) => `<span class="tag">#${esc(t)}</span>`).join("")}`;
  $("rTitle").textContent = e.title;
  if (e.category === "Friends Cafe") paintLines(e.content || "");
  else {
    const text = e.content || "";
    $("rBody").innerHTML = md(clip(text, 3000)) + (text.length > 3000 ? `<button type="button" id="rMore">全文を表示（約${text.length.toLocaleString()}字）</button>` : "");
  }
  $("rUrl").innerHTML = e.source_url ? linkify(e.source_url) : "";
}

$("rTagClear").addEventListener("click", () => { $("rTag").value = ""; applyTag(); });
// 入力中の指定。変わったときだけ絞り直す
let applied = wanted();
function applyTag() {
  try { localStorage.setItem(TAG_KEY, wanted() ? $("rTag").value.trim() : ""); } catch {}
  if (wanted() === applied) return;
  applied = wanted();
  bag = [];
  paint();
}
// 空欄にしたら、確定の操作を待たずにすぐ全件へ戻す（iPhoneでは change が届かないことがある）
for (const type of ["input", "search", "keyup"]) $("rTag").addEventListener(type, () => { if (!wanted()) applyTag(); });
for (const type of ["change", "blur"]) $("rTag").addEventListener(type, applyTag);
// Enterで画面が閉じないようにして、入力を確定する
$("rTag").addEventListener("keydown", (ev) => { if (ev.key === "Enter") { ev.preventDefault(); $("rTag").blur(); } });
$("randomBtn").addEventListener("click", () => {
  $("rTags").innerHTML = [...new Set(entries.flatMap((e) => e.tags))].sort().map((t) => `<option value="${esc(t)}">`).join(""); paint(); $("randomDlg").showModal(); $("randomDlg").scrollTop = 0; });
$("rBody").addEventListener("click", (ev) => {
  if (ev.target.closest("#rMore")) { $("rBody").innerHTML = md(entries.find((e) => e.id === last)?.content || ""); return; }
  const lines = [...$("rBody").querySelectorAll(".line")];
  const b = ev.target.closest(".line");
  if (b) setLine(b, !b.classList.contains("on"));
  else if (ev.target.closest("#rAll")) { const on = lines.some((l) => !l.classList.contains("on")); lines.forEach((l) => setLine(l, on)); }
  else return;
  $("rAll").textContent = lines.every((l) => l.classList.contains("on")) ? "訳を隠す" : "訳を全部見る";
});
$("rNext").addEventListener("click", () => { paint(); $("randomDlg").scrollTop = 0; });
// 絞り込みを解除して一覧のカードへ移り、本文を開いて枠で示す
$("rJump").addEventListener("click", () => {
  const id = last;
  $("randomDlg").close();
  activeCat = "すべて"; favOnly = false; $("search").value = "";
  $("favFilter").setAttribute("aria-pressed", "false");
  render();
  const card = [...document.querySelectorAll("#list .entry")].find((c) => c.dataset.id === String(id));
  if (!card) return;
  const body = card.querySelector(".body");
  body?.classList.remove("clamp");
  showFull(body);
  const top = document.querySelector(".stickyTop");
  const offset = getComputedStyle(top).position === "sticky" ? top.offsetHeight : 0;
  window.scrollTo({ top: card.getBoundingClientRect().top + window.scrollY - offset - 10 });
  card.classList.add("found");
  setTimeout(() => card.classList.remove("found"), 2500);
});
$("rDel").addEventListener("click", () => asking(true));
$("rDelNo").addEventListener("click", () => asking(false));
$("rDelYes").addEventListener("click", async () => {
  const id = last;
  $("rDelYes").disabled = true;
  // 実際に消えた行が返ってきたときだけ、削除できたとみなす
  const { data, error } = await sb.from("learnings").delete().eq("id", id).select("id");
  $("rDelYes").disabled = false;
  if (error || !data?.length) { $("rMsg").textContent = "削除できませんでした。通信状況を確認してください。"; return; }
  entries = entries.filter((e) => e.id !== id);
  render();
  paint();
  $("rMsg").textContent = "削除しました。";
});
})();
