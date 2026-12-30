#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
message() {
 case "${LC_ALL:-${LC_MESSAGES:-${LANG:-en}}}" in zh*|ZH*) echo "$2";; *) echo "$1";; esac
}
profile="${1:-desktop}"
case "$profile" in desktop|web) ;; *) message 'Use desktop or web' '请选择 desktop 或 web'; exit 2;; esac
home="${DSH_HOME:-$HOME/.dsh}"
dest="$home/profiles/$profile"
runtime="$home/dsh-runtimes/dsh-primary-runtime/dependencies"
if [[ ! -f "$dest/package.json" || ! -f "$runtime/pnpm/bin/pnpm.cjs" ]]; then
 message "Start DeepSeek Harness and initialize the $profile profile first." "请先启动 DeepSeek Harness 并初始化 $profile 环境。"; exit 1
fi
export PATH="$runtime/node/bin:/opt/homebrew/bin:/usr/local/bin:$PATH"
archive="dsh-ai-us-stock-analysis-0.11.19.tgz"
test -f "$archive"
backup="$(mktemp -d "$dest/analysis-stock-backup-XXXXXX")"
cp "$dest/package.json" "$backup"
if test -e "$dest/pnpm-lock.yaml"; then cp "$dest/pnpm-lock.yaml" "$backup"; fi
message "Configuration backup: $backup" "配置备份 $backup"
mkdir -p "$home/dsh-ai-us-stock-analysis/packages"
saved="$home/dsh-ai-us-stock-analysis/packages/$archive"
cp "$archive" "$saved"
node "$runtime/pnpm/bin/pnpm.cjs" --dir "$dest" add -w --offline --ignore-scripts "file:$saved"
node - "$dest/package.json" <<'JS'
const fs=require('node:fs'),file=process.argv[2]
const pkg=JSON.parse(fs.readFileSync(file,'utf8'))
const bundles=pkg.dsh?.profile?.bundles
if(!Array.isArray(bundles))throw Error('Unknown profile format')

const current='dsh-ai-us-stock-analysis'
const next=[...bundles]
if(!next.includes(current)) next.push(current)
if(JSON.stringify(next)!==JSON.stringify(bundles)){
 pkg.dsh.profile.bundles=next
 fs.writeFileSync(file+'.analysis-tmp',JSON.stringify(pkg,null,2)+'\n')
 fs.renameSync(file+'.analysis-tmp',file)
}
JS
message "AI US Stock Analysis installed. Restart DeepSeek Harness." "AI US Stock Analysis 已安装。请重启 DeepSeek Harness。"
