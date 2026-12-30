// 色の設定（RGBスライダー、HEX、和名・西洋名）
(() => {
const KEY = "accentColor", DEFAULT = "#005CAF";
const root = document.documentElement, el = (id) => document.getElementById(id);
const dark = matchMedia("(prefers-color-scheme: dark)");
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const hex = (c) => "#" + c.map((v) => Math.round(v).toString(16).padStart(2, "0")).join("").toUpperCase();
const mix = (a, b, t) => rgb(a).map((v, i) => v * t + rgb(b)[i] * (1 - t));
const lin = (v) => (v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
const lum = (h) => { const [r, g, b] = rgb(h).map(lin); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const lab = (h) => {
  const [r, g, b] = rgb(h).map(lin);
  const f = (t) => t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116;
  const x = f((0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047), y = f(0.2126 * r + 0.7152 * g + 0.0722 * b), z = f((0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
};
const nearest = (list, h) => {
  const t = lab(h);
  let best, min = Infinity;
  for (const item of list) {
    const d = lab(item.at(-1)).reduce((s, v, i) => s + (v - t[i]) ** 2, 0);
    if (d < min) { min = d; best = item; }
  }
  return best;
};

let stored = null;
try { stored = localStorage.getItem(KEY); } catch {}
if (!/^#[0-9A-F]{6}$/.test(stored || "")) stored = null;

// 保存した色がないときは、index.html の元の配色のまま
function apply() {
  if (!stored) { root.style.removeProperty("--accent"); root.style.removeProperty("--accent-soft"); return; }
  let accent = stored;
  if (dark.matches) for (let t = 1; contrast(accent, "#1C2024") < 4.5 && t > 0; t -= 0.05) accent = hex(mix(stored, "#FFFFFF", t));
  root.style.setProperty("--accent", accent);
  root.style.setProperty("--accent-soft", hex(mix(stored, dark.matches ? "#1C2024" : "#FFFFFF", dark.matches ? 0.25 : 0.12)));
}

function show() {
  const h = stored || DEFAULT;
  rgb(h).forEach((v, i) => { const k = "RGB"[i]; el("c" + k).value = v; el("v" + k).textContent = v; });
  el("cSwatch").style.background = h;
  el("cHex").textContent = h;
  const ja = nearest(COLORS_JA, h), en = nearest(COLORS_EN, h);
  el("cJa").textContent = `${ja[2] === h ? "" : "近い色："}${ja[0]}（${ja[1]}）${ja[2]}`;
  el("cEn").textContent = `${en[1] === h ? "" : "近い色："}${en[0]} ${en[1]}`;
  el("cWarn").textContent = contrast(h, "#FFFFFF") < 4.5 ? "薄い色のため、明るい画面では文字が読みにくくなります。" : "";
}

function set(value) {
  stored = value;
  try { value ? localStorage.setItem(KEY, value) : localStorage.removeItem(KEY); } catch {}
  apply(); show();
}

["cR", "cG", "cB"].forEach((id) => el(id).addEventListener("input", () => set(hex(["cR", "cG", "cB"].map((i) => Number(el(i).value))))));
el("colorBtn").addEventListener("click", () => { show(); el("colorDlg").showModal(); });
el("cReset").addEventListener("click", () => set(null));
dark.addEventListener("change", apply);
apply();
})();
