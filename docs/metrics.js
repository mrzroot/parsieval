const affix = /(?:\s|^)(?:ن?م[یي])\s+\S+|\S+\s+(?:ها|های|هایی|ام|ات|اش|ایم|اید|اند)(?=\s|$|[.،؛:])/g;

export function evaluate(text, expectJson = false) {
  const arabic = [...text.matchAll(/[\u064a\u0643\u0629]/g)].length;
  const bidi = [...text.matchAll(/[\u202a-\u202e\u2066-\u2069]/g)].length;
  const spaced = [...text.matchAll(affix)].length;
  const zwnj = [...text.matchAll(/\u200c/g)].length;
  const digitStyles = [];
  const issues = [];
  let penalty = 0;
  if (arabic) {
    penalty += Math.min(25, arabic * 5);
    issues.push({ code: "ARABIC_YEH_KAF", count: arabic });
  }
  if (bidi) {
    penalty += 25;
    issues.push({ code: "BIDI_TROJAN_CONTROL", count: bidi });
  }
  if (spaced) {
    penalty += Math.min(20, spaced * 4);
    issues.push({ code: "MISSING_ZWNJ_AFFIX", count: spaced });
  }
  if (/[\u06f0-\u06f9]/.test(text)) digitStyles.push("persian");
  if (/[\u0660-\u0669]/.test(text)) digitStyles.push("arabic-indic");
  const prose = text.replace(/```[\s\S]*?```|https?:\/\/\S+|`[^`]+`/g, " ");
  if (/(?<![A-Za-z0-9_:/.-])[0-9]+(?![A-Za-z0-9_.-])/.test(prose)) digitStyles.push("ascii");
  if (digitStyles.length > 1 || digitStyles.includes("arabic-indic")) {
    penalty += 15;
    issues.push({ code: "MIXED_DIGIT_SETS", count: digitStyles.length });
  }
  let jsonValid = null;
  if (expectJson) {
    try {
      JSON.parse(text);
      jsonValid = true;
    } catch {
      jsonValid = false;
      penalty += 30;
      issues.push({ code: "INVALID_JSON", count: 1 });
    }
  }
  return { score: Math.max(0, 100 - penalty), zwnj, digitStyles, jsonValid, issues };
}
