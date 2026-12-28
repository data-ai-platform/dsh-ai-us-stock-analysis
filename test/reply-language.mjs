import { test } from "node:test";
import assert from "node:assert/strict";
import {
  conversationLanguage,
  controlLanguage,
  replyLanguage,
  replyInstruction,
} from "../src/language.ts";
for (const [q, expected] of [
  ["比较 BTC、ETH 和 NVDA 的走势", "zh"],
  ["Rank GPT and DeepSeek by token usage", "en"],
  ["Compare 谷歌 and Apple over the last month", "en"],
  ["GOOGL 过去五天怎么样？", "zh"],
  ["请用英文回答：比较 BTC 和 ETH", "en"],
  ["排名，回答用英文", "en"],
  ["Compare BTC and ETH. Reply in Simplified Chinese.", "zh"],
  ["用中文回答：Rank the models", "zh"],
  ["Explain the label “用中文回答” in two sentences", "en"],
  ["不要用英文回答，看看美股", "zh"],
  ["Compare volumes; do not answer in Chinese.", "en"],
  ["先用中文回答，最后改用英文", "en"],
])
  test(`reply language: ${q}`, () => assert.equal(replyLanguage(q), expected));
test("language instructions cover both prose and charts", () => {
  assert.match(replyInstruction("zh"), /简体中文.*图例/);
  assert.match(replyInstruction("en"), /chart legends.*English/);
});

test("controls follow conversation language, not the requested output language", () => {
  for (const [q, want] of [
    ["分析 TSLA，用英文回答", "zh"],
    ["Show BTC. Answer in Chinese.", "en"],
    ["英偉達最近走勢", "zh"],
    ["株価の推移を分析してください", "en"],
    ["삼성 株価 비교", "en"],
    ["Analiza BTC y ETH", "en"],
    ["TSLA MACD", "en"],
    ["", "en"],
  ]) {
    assert.equal(conversationLanguage(q), want, q);
    assert.equal(controlLanguage({ title: q }), want, q);
  }
  assert.equal(controlLanguage({ uiLang: "zh", lang: "en" }), "zh");
  assert.equal(controlLanguage({ uiLang: "en", lang: "zh" }), "en");
});
