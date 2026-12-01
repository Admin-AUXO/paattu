set -u
cd "A:/Trip Plan/Song-Chooser/data"
while [ ! -f rerun.done ]; do sleep 15; done
sleep 240
push() {
  node merge.mjs | sed -n 2p
  node art.mjs
  node ../app/build.mjs
  cd ..
  node -e '
const fs=require("fs"),{execSync}=require("child_process");
const env=Object.fromEntries(fs.readFileSync(".secrets.env","utf8").split("\n").filter(Boolean).map(l=>[l.slice(0,l.indexOf("=")),l.slice(l.indexOf("=")+1).trim()]));
const files=execSync("git add -A --dry-run").toString().split("\n").filter(Boolean).map(l=>l.replace(/^add \x27|\x27$/g,""));
let hits=0;for(const f of files){if(!fs.existsSync(f))continue;const t=fs.readFileSync(f,"utf8");for(const [k,v] of Object.entries(env)){if(v.length>8&&k!=="PAATTU_SUPABASE_REF"&&t.includes(v))hits++}if(/sbp_[0-9a-f]{20,}|eyJ[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{20,}|dzkpjsfrktajetitatpz/.test(t))hits++}
console.log("secret hits",hits);process.exit(hits?1:0)' || { echo "SECRET HIT, not pushing"; cd data; return 1; }
  git add -A 2>/dev/null
  git -c user.name="Admin-AUXO" -c user.email="admin-auxo@users.noreply.github.com" commit -q -m "$1

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>" || true
  git pull -q --rebase 2>&1 | tail -1
  git push -q 2>&1 | tail -1
  sleep 12
  id=$(gh run list -R Admin-AUXO/paattu --limit 1 --json databaseId --jq '.[0].databaseId')
  gh run watch $id -R Admin-AUXO/paattu --exit-status >/dev/null 2>&1
  echo "deploy: $(gh run view $id -R Admin-AUXO/paattu --json conclusion --jq .conclusion)"
  cd data
}
node picks.mjs picks-heroes.txt 2>&1 | tail -1
push "New song card, album art, better search and font, Ajith, hero and Hindi songs"
node art.mjs --net 2>&1 | tail -2
push "More album art"
echo chain2 finished
