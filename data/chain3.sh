cd "$(dirname "$0")"
for f in picks-new-english picks-new-hindi picks-new-south picks-new-tamil picks-new-tamil-a picks-new-tamil-b; do node picks.mjs $f.txt > $f.log 2>&1; done
node merge.mjs > merge3.log 2>&1
node art-wiki.mjs > art-wiki2.log 2>&1
node people-art.mjs --min=2 > people2.log 2>&1
timeout 900 node art.mjs --net > art-net2.log 2>&1
node merge.mjs >> merge3.log 2>&1
touch chain3.done
