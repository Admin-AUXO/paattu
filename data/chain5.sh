cd "$(dirname "$0")"
until [ "$(curl -s -o /dev/null -w '%{http_code}' 'https://itunes.apple.com/search?term=test&entity=song&limit=1')" = "200" ]; do sleep 60; done
for f in picks-new-tamil-b picks-new-tamil-a picks-new-tamil picks-new-south picks-new-hindi picks-new-english; do node picks.mjs $f.txt > $f.log 2>&1; done
node merge.mjs > merge5.log 2>&1
node art-wiki.mjs > art-wiki5.log 2>&1
node people-art.mjs --min=2 > people5.log 2>&1
timeout 1200 node art.mjs --net > art-net5.log 2>&1
node merge.mjs >> merge5.log 2>&1
touch chain5.done
