cd "$(dirname "$0")"
while [ ! -f chain3.done ]; do sleep 10; done
for f in picks-new-english picks-new-hindi; do node picks.mjs $f.txt > $f.log 2>&1; done
node merge.mjs > merge4.log 2>&1
touch chain4.done
