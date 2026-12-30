import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync } from "node:fs";
import assert from "node:assert/strict";

const read = (path) => readFileSync(path, "utf8");
const pkg = JSON.parse(read("package.json"));
assert.equal(pkg.name, "dsh-ai-us-stock-analysis");
assert.equal(pkg.dsh.bundle.patch, "./cordis.patch.yml");
assert.ok(read("cordis.patch.yml").includes("name: '" + pkg.name + "'"));
const locales = ["en", "zh"].map((lang) =>
  JSON.parse(read("locale/" + lang + ".json")),
);
assert.deepEqual(
  Object.keys(locales[0].messages).sort(),
  Object.keys(locales[1].messages).sort(),
);
const images = JSON.parse(read("screenshots.json"));
assert.equal(new Set(images).size, 4);
for (const asset of [...images, "assets/us-stock.png"]) {
  assert.match(asset, /^assets\/[a-z-]+\.png$/);
  assert.equal(readFileSync(asset).subarray(1, 4).toString(), "PNG");
}
for (const lang of ["en", "zh"]) {
  const gif = "assets/tour-" + lang + ".gif";
  assert.equal(readFileSync(gif).subarray(0, 3).toString(), "GIF");
  const doc = read(lang === "en" ? "README.md" : "README.zh.md");
  assert.ok(doc.includes(gif));
  assert.ok(
    doc.includes(
      "/releases/download/v" +
        pkg.version +
        "/" +
        pkg.name +
        "-" +
        pkg.version +
        ".tgz",
    ),
  );
}
execFileSync("npm", ["run", "build"], { stdio: "inherit" });
execFileSync(process.execPath, ["scripts/check-bundle.mjs"], {
  stdio: "inherit",
});
mkdirSync("dist", { recursive: true });
const [pack] = JSON.parse(
  execFileSync("npm", ["pack", "--ignore-scripts", "--json", "--pack-destination", "dist"], {
    encoding: "utf8",
  }),
);
assert.equal(pkg.icon, "assets/us-stock.png");
const expected = [
  pkg.icon,
  "package.json",
  "README.md",
  "THIRD-PARTY-NOTICES.txt",
  "README.zh.md",
  "lib/index.js",
  "lib/client.js",
  "cordis.patch.yml",
  "locale/en.json",
  "locale/zh.json",
  ...locales.map((l) => l.meta.detail),
];
assert.deepEqual(pack.files.map((f) => f.path).sort(), expected.sort());
for (const path of expected) {
  if (path === pkg.icon) continue;
  assert.doesNotMatch(
    read(path),
    /\.woa\.com|\/Users\/|-----BEGIN [^\n]*PRIVATE KEY|(?:ghp_|github_pat_|ark_|domery_sk_)[\w-]{16,}|[?&](?:q-signature|x-cos-security-token)=/i,
    path,
  );
}
console.log(
  "Verified",
  pack.filename,
  pack.files.length,
  "files",
  pack.size,
  "bytes",
  pack.integrity,
);
