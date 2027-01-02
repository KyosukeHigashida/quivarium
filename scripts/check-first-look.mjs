// 画面に関わる変更の PR に「初見:」の記録があるかを調べる。書式は production/QUALITY.md。
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

// 作品と共通画面のうち、試験・文書・作品情報だけの変更は画面を変えない。
export const changesScreen = path => /^(works\/[^/]+|assets)\//.test(path)
  && !/(\.md|\.test\.mjs|\/browser\.scenario\.mjs|\/work\.json)$/.test(path);

export function hasRecord(body) {
  const text = body.replace(/<!--[\s\S]*?-->/g, "");
  const line = text.match(/^[ \t>*-]*初見[*]*[ \t]*[:：][*]*[ \t]*(\S.*)$/m)?.[1];
  // 「対象外」だけでは理由が分からない。
  return Boolean(line) && !/^対象外[ \t。]*$/.test(line);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const changed = readFileSync(0, "utf8").split("\0").filter(changesScreen);
  if (!changed.length) console.log("画面に関わる変更はありません。");
  else if (hasRecord(readFileSync(process.argv[2], "utf8"))) console.log("初見の記録を確認しました。");
  else {
    console.error(`画面に関わる変更があります（${changed[0]} など ${changed.length} 件）。PR の本文に「初見: …」を書き、このチェックを再実行してください。書き方は production/QUALITY.md にあります。`);
    process.exitCode = 1;
  }
}
