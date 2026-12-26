cd "$(dirname "$0")"; seq 0 11 | xargs -P 4 -I{} sh -c 'a=$(({}*423)); b=$((a+423)); [ $b -gt 5075 ] && b=5075; node render.js seg 1 $a $b ch/$(printf %02d {}).mp4'
