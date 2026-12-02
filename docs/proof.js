import { evaluate } from "./metrics.js";

const words = {
  en: {
    skip: "Skip to comparison", preferences: "Preferences", language: "Language", theme: "Theme",
    system: "System", light: "Light", dark: "Dark",
    title: "The Persian proof desk",
    intro: "Compare two model responses. Locate missing half-spaces, Arabic letter forms, directional controls and inconsistent numerals.",
    compare: "Compare two responses", sample: "Load sample responses", response: "Response",
    json: "Check JSON syntax", score: "Score responses",
    privacy: "The comparison runs in this browser. The score covers the listed writing rules and JSON syntax.",
    cli: "Run ParsiEval locally", source: "Source and documentation", halfspaces: "Half-spaces",
    empty: "Enter a response to score it.", complete: "Enter both responses to compare them.",
    tie: "Both responses have the same score.", better: "Higher score under these rules",
    clean: "No findings under these rules.",
    ARABIC_YEH_KAF: "Arabic forms of yeh, kaf or heh",
    BIDI_TROJAN_CONTROL: "Invisible directional control",
    MISSING_ZWNJ_AFFIX: "Separated prefix or suffix",
    MIXED_DIGIT_SETS: "Inconsistent numeral sets",
    INVALID_JSON: "Invalid JSON syntax",
  },
  fa: {
    skip: "رفتن به مقایسه", preferences: "تنظیمات نمایش", language: "زبان", theme: "پوسته",
    system: "سیستم", light: "روشن", dark: "تیره",
    title: "میز غلط‌گیری فارسی",
    intro: "دو پاسخ مدل را مقایسه کنید و نیم‌فاصله‌های جاافتاده، شکل عربی حروف، نویسه‌های جهت‌دهی و ارقام ناهماهنگ را بیابید.",
    compare: "مقایسهٔ دو پاسخ", sample: "بارگذاری پاسخ‌های نمونه", response: "پاسخ",
    json: "بررسی ساختار JSON", score: "امتیازدهی به پاسخ‌ها",
    privacy: "مقایسه در مرورگر شما انجام می‌شود. امتیاز بر اساس قواعد نگارشی همین ابزار و ساختار JSON محاسبه می‌شود.",
    cli: "اجرای محلی پارسی‌اِوال", source: "کد منبع و مستندات", halfspaces: "نیم‌فاصله",
    empty: "برای امتیازدهی یک پاسخ وارد کنید.", complete: "برای مقایسه هر دو پاسخ را وارد کنید.",
    tie: "امتیاز دو پاسخ برابر است.", better: "امتیاز بالاتر بر اساس این قواعد",
    clean: "بر اساس این قواعد موردی یافت نشد.",
    ARABIC_YEH_KAF: "شکل عربی حروف ی، ک یا ه",
    BIDI_TROJAN_CONTROL: "نویسهٔ نامرئی کنترل جهت",
    MISSING_ZWNJ_AFFIX: "پیشوند یا پسوند جداشده",
    MIXED_DIGIT_SETS: "یکدست نبودن نوع ارقام",
    INVALID_JSON: "ساختار نامعتبر JSON",
  },
};

const root = document.documentElement;
const byId = id => document.getElementById(id);
const language = byId("language");
const theme = byId("theme");
const candidateA = byId("candidate-a");
const candidateB = byId("candidate-b");
const json = byId("json");
const samples = [candidateA.defaultValue, candidateB.defaultValue];
let lastScores = [];

function save(key, value) {
  try { localStorage.setItem(key, value); } catch {}
}

function renderResults() {
  const copy = words[root.lang];
  const number = new Intl.NumberFormat(root.lang);
  lastScores.forEach((report, index) => {
    const out = byId(index ? "result-b" : "result-a");
    if (!report) {
      out.textContent = copy.empty;
      return;
    }
    const score = document.createElement("strong");
    score.textContent = number.format(report.score) + " / " + number.format(100);
    const counts = document.createElement("span");
    counts.textContent = " · " + copy.halfspaces + " " + number.format(report.zwnj);
    const findings = document.createElement("ul");
    for (const issue of report.issues) {
      const item = document.createElement("li");
      item.textContent = copy[issue.code] + " · " + number.format(issue.count);
      findings.append(item);
    }
    if (!report.issues.length) {
      const item = document.createElement("li");
      item.textContent = copy.clean;
      findings.append(item);
    }
    out.replaceChildren(score, counts, findings);
  });
  const [a, b] = lastScores;
  byId("winner").textContent = !a || !b ? copy.complete
    : a.score === b.score ? copy.tie
    : copy.better + " · " + (a.score > b.score ? "A" : "B");
}

function scoreResponses() {
  lastScores = [candidateA.value, candidateB.value].map(text => text.trim() ? evaluate(text, json.checked) : null);
  renderResults();
}

function setLanguage(lang) {
  root.lang = lang;
  root.dir = lang === "fa" ? "rtl" : "ltr";
  for (const el of document.querySelectorAll("[data-copy]")) el.textContent = words[lang][el.dataset.copy];
  for (const el of document.querySelectorAll("[data-copy-label]")) el.setAttribute("aria-label", words[lang][el.dataset.copyLabel]);
  document.title = "ParsiEval · " + words[lang].title;
  renderResults();
}

language.value = root.lang;
theme.value = root.dataset.theme || "system";
language.addEventListener("change", () => {
  save("mrz-lang", language.value);
  const url = new URL(location.href);
  url.searchParams.set("lang", language.value);
  history.replaceState(history.state, "", url);
  setLanguage(language.value);
});
theme.addEventListener("change", () => {
  if (theme.value === "system") delete root.dataset.theme;
  else root.dataset.theme = theme.value;
  save("mrz-theme", theme.value);
});
byId("sample").addEventListener("click", () => {
  [candidateA.value, candidateB.value] = samples;
  json.checked = false;
  scoreResponses();
});
byId("proof").addEventListener("submit", event => {
  event.preventDefault();
  scoreResponses();
});
setLanguage(root.lang);
scoreResponses();
