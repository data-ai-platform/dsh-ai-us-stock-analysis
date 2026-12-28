export function language(value: unknown): "zh" | "en" {
  return typeof value === "string" && /^zh(?:[-_]|$)/i.test(value.trim())
    ? "zh"
    : "en";
}

export type ReplyLanguage = "zh" | "en";

// Resolve from the user's turn, before adding English tool / dataset instructions.
export function replyLanguage(question: string): ReplyLanguage {
  const text = question
    .normalize("NFKC")
    .replace(/`[^`]*`|“[^”]*”|「[^」]*」|"[^"\n]*"/gu, " ");
  const directives =
    /(?:\b(?:answer|respond|reply|write|report|explain|summari[sz]e|output|translate)(?:\s+(?:this|it|the report))?\s+(?:in|into)\s+(?:simplified\s+)?(english|chinese)\b|(?:请|用|使用|以|改用|换成|译成|翻译成)\s*(英文|英语|中文|汉语|简体中文)(?:\s*(?:回答|回复|输出|撰写|写|说明|总结))?|(中文|英文|英语|简体中文)\s*(?:回答|回复|输出)|\b(english|chinese)\s+(?:please|only)\b)/giu;
  let specified: ReplyLanguage | undefined;
  for (const m of text.matchAll(directives)) {
    if (
      /(?:不要|不用|别|勿|不|do not|don't|not)\s*$/iu.test(
        text.slice(0, m.index),
      )
    )
      continue;
    specified = /^(english|英文|英语)$/iu.test(m.slice(1).find(Boolean)!)
      ? "en"
      : "zh";
  }
  if (specified) return specified;
  return conversationLanguage(question);
}

// UI follows the original user turn, even when the requested report language differs.
export function conversationLanguage(question: string): ReplyLanguage {
  const raw = question.normalize("NFKC");
  const text = raw.replace(/`[^`]*`|“[^”]*”|「[^」]*」|"[^"\n]*"/gu, " ");
  const sample = /\p{Letter}/u.test(text) ? text : raw;
  const han = (sample.match(/\p{Script=Han}/gu) || []).length;
  if (!han) return "en";
  // Japanese and Korean often contain Han characters alongside their own scripts.
  if (/[\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/u.test(sample))
    return "en";
  const words = (sample.match(/\p{Script=Latin}+/gu) || []).filter((w) =>
    /\p{Lowercase_Letter}/u.test(w),
  );
  return words.length >= 4 && words.length > han ? "en" : "zh";
}

export function controlLanguage(meta: {
  uiLang?: string;
  lang?: string;
  title?: string;
}): ReplyLanguage {
  if (meta.uiLang) return meta.uiLang === "zh" ? "zh" : "en";
  // Older saved cards only have a turn language or title.
  if (meta.lang) return meta.lang === "zh" ? "zh" : "en";
  return conversationLanguage(typeof meta.title === "string" ? meta.title : "");
}

export function chartInstruction(lang: ReplyLanguage) {
  return lang === "zh"
    ? " 如果图表有助于说明结果，请直接在报告中画图展示。"
    : " When a chart helps explain the results, draw and display it directly in the report.";
}

export function replyInstruction(lang: ReplyLanguage) {
  return lang === "zh"
    ? " 除非用户明确指定其他输出语言，所有面向用户的内容均用简体中文，包括回答、报告、图例、坐标轴、表头和 HTML 提示。代码、标的、模型 ID 和单位原样保留。"
    : " Unless the user explicitly requests a different output language, write the answer, report, chart legends, axes, table headers and all HTML labels in English. Preserve tickers, model IDs and units.";
}
