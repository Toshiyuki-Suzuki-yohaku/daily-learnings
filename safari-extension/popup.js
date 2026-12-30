// YOHAKU Logに保存：ツールバーのボタンから開く小さな画面
const api = globalThis.browser ?? globalThis.chrome;
const $ = (id) => document.getElementById(id);
const say = (text, kind = "") => { $("msg").textContent = text; $("msg").className = "msg " + kind; };
let page = null;

// ---- ログイン（Supabase Auth を直接呼ぶ。トークンはこの拡張機能の中だけに保存） ----
async function authCall(path, body) {
  const res = await fetch(`${SUPABASE_URL}/auth/v1/${path}`, { method: "POST", headers: { apikey: SUPABASE_KEY, "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error_description || data.msg || data.message || `ログインできませんでした（${res.status}）`);
  const session = { access_token: data.access_token, refresh_token: data.refresh_token, expires_at: Math.floor(Date.now() / 1000) + (data.expires_in || 3600) };
  await api.storage.local.set({ session });
  return session;
}
async function getSession() {
  const { session } = await api.storage.local.get("session");
  if (!session) return null;
  if (session.expires_at - 60 > Date.now() / 1000) return session;
  try { return await authCall("token?grant_type=refresh_token", { refresh_token: session.refresh_token }); }
  catch { await api.storage.local.remove("session"); return null; }
}

// ---- データベース（learnings テーブル。user_id は Supabase が自動で入れる） ----
async function rest(path, init = {}) {
  const session = await getSession();
  if (!session) { showLogin(); throw new Error("ログインが切れました。もう一度ログインしてください。"); }
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, { ...init, headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${session.access_token}`, "Content-Type": "application/json", ...(init.headers || {}) } });
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new Error((data && (data.message || data.hint)) || `保存できませんでした（${res.status}）`);
  return data;
}

// ---- 画面 ----
function showLogin() { $("login").hidden = false; $("entry").hidden = true; $("logout").hidden = true; }
function showEntry() { $("login").hidden = true; $("entry").hidden = false; $("logout").hidden = false; }
const updateCount = () => { $("count").textContent = `${$("content").value.length.toLocaleString()} 字`; };

function categoryFor(url) {
  let host = ""; try { host = new URL(url).hostname; } catch {}
  if (/(^|\.)note\.com$/.test(host)) return "note";
  if (host === "notebooklm.google.com") return "NotebookLM";
  return "Web";
}

async function readPage() {
  say("ページを読み込んでいます…");
  const [tab] = await api.tabs.query({ active: true, currentWindow: true });
  if (!tab || !/^https?:/.test(tab.url || "")) { say("このページは読み取れません。noteなどの記事を開いてから押してください。", "err"); return; }
  const [result] = await api.scripting.executeScript({ target: { tabId: tab.id }, func: extractPage });
  page = result.result;
  let title = page.title;
  if (/(^|\.)note\.com$/.test(new URL(page.url).hostname)) title = title.replace(/｜[^｜]*$/, ""); // 「記事名｜著者名」の著者名を外す
  const head = [page.author && `著者：${page.author}`, page.published && `公開：${page.published.slice(0, 10)}`].filter(Boolean).join("／");
  $("title").value = title.slice(0, 200);
  $("content").value = (head && !page.selected ? `> ${head}\n\n` : "") + page.body;
  $("url").value = page.url;
  $("cat").value = categoryFor(page.url);
  updateCount();
  say(page.selected ? "選択した部分を読み込みました。" : "");
  checkDuplicate(page.url);
}

async function checkDuplicate(url) {
  $("dup").hidden = true;
  try {
    const rows = await rest(`learnings?select=title,learned_on&source_url=eq.${encodeURIComponent(url)}&limit=1`);
    if (rows && rows.length) { $("dup").textContent = `この記事は ${rows[0].learned_on} に「${rows[0].title}」として登録済みです。保存するともう1件増えます。`; $("dup").hidden = false; }
  } catch {}
}

$("login").addEventListener("submit", async (ev) => {
  ev.preventDefault();
  say("ログイン中…");
  try { await authCall("token?grant_type=password", { email: $("email").value.trim(), password: $("pass").value }); $("pass").value = ""; showEntry(); await readPage(); }
  catch (e) { say(/invalid/i.test(e.message) ? "メールアドレスかパスワードが違います。" : e.message, "err"); }
});
$("logout").addEventListener("click", async () => { await api.storage.local.remove("session"); showLogin(); say("ログアウトしました。"); });
$("reload").addEventListener("click", () => readPage().catch((e) => say(e.message, "err")));
$("content").addEventListener("input", updateCount);

$("entry").addEventListener("submit", async (ev) => {
  ev.preventDefault();
  const row = {
    title: $("title").value.trim(),
    content: $("content").value,
    category: $("cat").value.trim() || "メモ",
    tags: [...new Set($("tags").value.split(/[\s,、]+/).map((t) => t.replace(/^#/, "").trim()).filter(Boolean))],
    source_url: $("url").value.trim() || null,
  };
  $("save").disabled = true; say("保存しています…");
  try {
    await rest("learnings", { method: "POST", headers: { Prefer: "return=minimal" }, body: JSON.stringify(row) });
    say(`保存しました（${row.content.length.toLocaleString()} 字）。`, "ok");
    $("dup").hidden = true;
  } catch (e) { say(e.message, "err"); }
  finally { $("save").disabled = false; }
});

(async () => {
  try {
    if (await getSession()) { showEntry(); await readPage(); }
    else showLogin();
  } catch (e) { say(e.message, "err"); }
})();
