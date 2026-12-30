// 偶然の1件：過去の記録をランダムに1件表示する（絞り込みに関係なく全件が対象）
(() => {
let bag = [], last = null;

function asking(on) { $("rConfirm").hidden = !on; $("rMsg").textContent = ""; }

function pick() {
  bag = bag.filter((id) => entries.some((e) => e.id === id));
  if (!bag.length) {
    // 全件をひと通り出すまで、同じ記録は出さない
    bag = entries.map((e) => e.id);
    for (let i = bag.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [bag[i], bag[j]] = [bag[j], bag[i]]; }
    if (bag.length > 1 && bag[bag.length - 1] === last) bag.unshift(bag.pop());
  }
  last = bag.pop();
  return entries.find((e) => e.id === last);
}

function paint() {
  const e = pick();
  asking(false);
  $("rDel").hidden = !e;
  $("rNext").hidden = entries.length < 2;
  if (!e) { $("rMeta").innerHTML = ""; $("rTitle").textContent = "まだ記録がありません"; $("rBody").innerHTML = ""; $("rUrl").innerHTML = ""; return; }
  $("rMeta").innerHTML = `<span class="date">登録日 ${e.learned_on.replaceAll("-", "/")}</span><span class="cat">${esc(e.category)}</span>${e.tags.map((t) => `<span class="tag">#${esc(t)}</span>`).join("")}`;
  $("rTitle").textContent = e.title;
  $("rBody").innerHTML = md(e.content || "");
  $("rUrl").innerHTML = e.source_url ? linkify(e.source_url) : "";
}

$("randomBtn").addEventListener("click", () => { paint(); $("randomDlg").showModal(); $("randomDlg").scrollTop = 0; });
$("rNext").addEventListener("click", () => { paint(); $("randomDlg").scrollTop = 0; });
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
