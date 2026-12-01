cd "$(dirname "$0")"
for f in $(ls picks*.txt | grep -v -e '^picks-new-' -e '-log.txt$'); do timeout 600 node picks.mjs $f > ${f%.txt}.rlog 2>&1; echo "$f $(tail -1 ${f%.txt}.rlog | cut -c1-90)"; done > rerun2.log
touch rerun2.done
