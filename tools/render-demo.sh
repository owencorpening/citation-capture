#!/usr/bin/env bash
# Renders the Citation Capture demo videos from the recorded clips, to the
# Cut 1 and Cut 2 tables in docs/demo/script.md.
#
#   tools/render-demo.sh                 # clips from ~/Videos/citation-capture-demo/
#   CLIPS=/some/dir tools/render-demo.sh
#   CUTS=1 tools/render-demo.sh          # Cut 1 only (needs only clips A, B, D)
#
# Clips are found by name, any extension: A-tarasoff, B-brown, C-lotus,
# D-miranda, E-unsupported, F-install. Cards come from docs/demo/cards/
# (node tools/demo-cards.js). Writes, never committed (dist/demo/ is ignored):
#   dist/demo/linkedin-1920.mp4    Cut 1, 30 s, 1920x1080
#   dist/demo/linkedin-square.mp4  Cut 1, 30 s, 1080x1080
#   dist/demo/install-page.mp4     Cut 2, 65 s, 1920x1080
#   dist/demo/frames/              one frame from the middle of every shot
#
# In-points: where each shot starts inside its clip, in seconds. Defaults are
# from the 2026-12-07 recordings (full-screen Spectacle, 3840x2160, Chrome at
# 1.5x), measured from frame brightness and checked on frames:
#   A-tarasoff: cursor on the bookmark 5.5 s, click 6.2 s (box 6.30 s), Copy
#               9.1 s ("Copied." 9.17 s), Brief tab 13.29 s, paste 15.90 s
#   B-brown:    click 6.3 s (box 6.38 s);  D-miranda: click 6.5 s (box 6.62 s)
#   C-lotus:    click 5.7 s (box 5.78 s);  E-unsupported: click 5.8 s (box 5.88 s)
#   F-install:  cursor on the button 5.0 s, drag from 6.0 s, on the bar 8.3 s,
#               dropped 9.3 s (the bar was empty before)
# Spectacle's "Recording" notice covers the bottom right until about 4 s, so
# no shot starts before 4.3 s. Both cuts show A in three pieces: up to the
# Copy click, the click itself, and the paste (the 6 s wait between is cut).
# A shot longer than what's left of its clip holds the clip's last frame.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
CLIPS="${CLIPS:-$HOME/Videos/citation-capture-demo}"
CARDS="$ROOT/docs/demo/cards"
OUT="$ROOT/dist/demo"
WORK="$OUT/work"
FPS=30

A_IN="${A_IN:-4.7}"          # cursor heading for the bookmark, 1.5 s before the click
A_COPY="${A_COPY:-8.7}"      # 0.4 s before the Copy click
A_PASTE="${A_PASTE:-15.1}"   # the Brief tab, 0.8 s before the paste
B_IN="${B_IN:-4.8}"; D_IN="${D_IN:-5.0}"   # 1.5 s before the click
C_IN="${C_IN:-4.3}"; E_IN="${E_IN:-4.4}"   # 1.4 s before the click
F_IN="${F_IN:-4.5}"          # cursor heading for the button, 1.5 s before the drag
CUTS="${CUTS:-1 2}"

# Where Chrome's bars end, as fractions of the clip's height (2026-12-07
# recordings: 180, 272 and 2096 of 2160 lines). Above BAR_TOP: tabs and the
# address bar (it shows a local file path on the Brief tab), never shown.
# BAR_TOP to PAGE_TOP: the bookmarks bar. Below PAGE_BOTTOM: the desktop's
# taskbar.
BAR_TOP="${BAR_TOP:-0.0833}"; PAGE_TOP="${PAGE_TOP:-0.1259}"; PAGE_BOTTOM="${PAGE_BOTTOM:-0.9704}"
BOX_SIDE="${BOX_SIDE:-0.5556}"   # square crop's side for the box, of the height (1200 of 2160)
BRIEF_W="${BRIEF_W:-1.0185}"     # brief crop's width, of the height (2200 of 2160)
ZOOM_W="${ZOOM_W:-0.8889}"       # wide zoom crop's width, of the height (1920 of 2160: 1:1 at 4K)
BRIEF_X="${BRIEF_X:-0.493}"      # ...centred on the pasted line (x 856 to 2930 of 3840), with margins

# Captions: Inter, cream on a 70 percent ink band, bottom centre.
FONT="${CAPTION_FONT:-$(fc-match -f '%{file}' 'Inter:style=Medium')}"
CAPTION_SIZE=48            # text height in px at 1080 lines

command -v ffmpeg >/dev/null || { echo "ffmpeg is needed" >&2; exit 1; }
[ -f "$FONT" ] || { echo "caption font not found: $FONT (set CAPTION_FONT)" >&2; exit 1; }

clip() { # clip NAME -> path of ~/Videos/citation-capture-demo/NAME.*
  local f
  f=$(find "$CLIPS" -maxdepth 1 -type f -name "$1.*" | sort | head -1)
  [ -n "$f" ] || { echo "missing clip: $CLIPS/$1.* (see docs/demo/script.md, Clips to record)" >&2; exit 1; }
  echo "$f"
}

# shot OUTFILE SIZE(1920|square) SOURCE IN DURATION CROP CAPTION
#   SOURCE: a clip name, or card:title / card:end
#   CROP: wide = the page plus the bookmarks bar, letterboxed; or, for a
#         box you can read in a small player, zoom = 16:9 at the page's top
#         right (the box twice the size), zoomtext = 16:9 around the pasted
#         line in the brief.
#         square: tr = a square at the top right of the page, where the box
#         opens; top = the page's full height at the centre, letterboxed, for
#         the brief after the paste
shot() {
  local out=$1 size=$2 src=$3 in=$4 dur=$5 crop=$6 caption=$7
  local W H fit input
  if [ "$size" = square ]; then W=1080; H=1080; else W=1920; H=1080; fi

  if [[ $src == card:* ]]; then
    local tag=1920; [ "$size" = square ] && tag=1080
    input=(-loop 1 -framerate $FPS -t "$dur" -i "$CARDS/${src#card:}-$tag.png")
    fit="scale=$W:$H,setsar=1"
  else
    input=(-ss "$in" -i "$(clip "$src")")
    local box="scale=$W:$H:force_original_aspect_ratio=decrease,pad=$W:$H:(ow-iw)/2:(oh-ih)/2:color=0x1E2226"
    if [ "$size" = square ] && [ "$crop" = top ]; then
      fit="crop=ih*$BRIEF_W:ih*($PAGE_BOTTOM-$PAGE_TOP):iw*$BRIEF_X-ow/2:ih*$PAGE_TOP,$box"
    elif [ "$size" = square ]; then
      # Scaled to 1080 the box's citation stays readable on a phone.
      fit="crop=ih*$BOX_SIDE:ih*$BOX_SIDE:iw-ow:ih*$PAGE_TOP,scale=$W:$H"
    elif [ "$crop" = zoom ]; then
      fit="crop=ih*$ZOOM_W:ih*$ZOOM_W*9/16:iw-ow:ih*$PAGE_TOP,scale=$W:$H"
    elif [ "$crop" = zoomtext ]; then
      fit="crop=ih*$BRIEF_W:ih*$BRIEF_W*9/16:iw*$BRIEF_X-ow/2:ih*$PAGE_TOP,scale=$W:$H"
    else
      fit="crop=iw:ih*($PAGE_BOTTOM-$BAR_TOP):0:ih*$BAR_TOP,$box"
    fi
    # hold the last frame if the clip runs out before the shot ends
    fit="$fit,setsar=1,fps=$FPS,tpad=stop_mode=clone:stop_duration=$dur"
  fi

  local vf="$fit,format=yuv420p"
  if [ -n "$caption" ]; then
    # Wrap to fit (one line at 1920 wide for every caption in the script),
    # then one band across the bottom and one centred drawtext per line:
    # drawtext's own multi-line centring draws a missing-glyph box at each
    # line break in ffmpeg 8.
    local width=64 pitch=$((CAPTION_SIZE + 16)) pad=28 lines=() i
    [ "$size" = square ] && width=30
    mapfile -t lines < <(printf '%s' "$caption" | fold -s -w "$width" | sed 's/ *$//')
    local band=$(( ${#lines[@]} * pitch - 16 + 2 * pad ))
    vf="$vf,drawbox=x=0:y=ih-$band-48:w=iw:h=$band:color=0x1E2226@0.7:t=fill"
    for i in "${!lines[@]}"; do
      printf '%s' "${lines[$i]}" > "$out.$i.txt"
      vf="$vf,drawtext=fontfile='$FONT':textfile='$out.$i.txt':fontsize=$CAPTION_SIZE:fontcolor=0xF4F1EA:y_align=font:x=(w-text_w)/2:y=h-$band-48+$pad+$((i * pitch))"
    done
  fi

  ffmpeg -nostdin -hide_banner -loglevel error -y "${input[@]}" -t "$dur" -vf "$vf" -an \
    -c:v libx264 -preset medium -crf 18 -r $FPS -pix_fmt yuv420p "$out"
}

# cut NAME SIZE, then lines of: SOURCE|IN|DURATION|CROP|CAPTION on stdin
cut_video() {
  local name=$1 size=$2 n=0 list="$WORK/$1.list"
  mkdir -p "$WORK" "$OUT/frames"
  : > "$list"
  local t=0
  while IFS='|' read -r src in dur crop caption; do
    [ -n "$src" ] || continue
    n=$((n + 1))
    local seg; seg=$(printf '%s/%s-%02d.mp4' "$WORK" "$name" "$n")
    shot "$seg" "$size" "$src" "$in" "$dur" "$crop" "$caption"
    echo "file '$seg'" >> "$list"
    # one frame from the middle of the shot, named by its time in the cut
    local mid; mid=$(awk -v t="$t" -v d="$dur" 'BEGIN{printf "%.1f", t + d/2}')
    ffmpeg -nostdin -hide_banner -loglevel error -y -ss "$(awk -v d="$dur" 'BEGIN{print d/2}')" -i "$seg" -frames:v 1 \
      "$(printf '%s/frames/%s-%02d-at-%ss.png' "$OUT" "$name" "$n" "$mid")"
    t=$(awk -v t="$t" -v d="$dur" 'BEGIN{print t + d}')
  done
  ffmpeg -nostdin -hide_banner -loglevel error -y -f concat -safe 0 -i "$list" -c copy -movflags +faststart "$OUT/$name.mp4"
  printf '%-22s %5.2f s  (planned %s s)\n' "$name.mp4" \
    "$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$OUT/$name.mp4")" "$t"
}

mkdir -p "$OUT"
rm -f "$OUT"/frames/*.png

for c in title-1920 title-1080 end-1920 end-1080; do
  [ -f "$CARDS/$c.png" ] || { echo "missing card $CARDS/$c.png: run node tools/demo-cards.js" >&2; exit 1; }
done

# Cut 1: LinkedIn, 30 seconds (script.md, "Cut 1")
CUT1="card:title|0|3||
A-tarasoff|$A_IN|4.2|tr|Bluebook-correct: regional reporter, standard abbreviations.
A-tarasoff|$A_COPY|1.5|tr|Copy. Paste. Done.
A-tarasoff|$A_PASTE|4|top|Copy. Paste. Done.
B-brown|$B_IN|6.9|tr|Any case on Google Scholar.
D-miranda|$D_IN|6.4|tr|And on CourtListener.
card:end|0|4||"
if [[ " $CUTS " == *" 1 "* ]]; then
  cut_video linkedin-1920 1920 <<< "$CUT1"
  cut_video linkedin-square square <<< "$CUT1"
fi

# Cut 2: install page, 65 seconds (script.md, "Cut 2"). It plays in a
# 600 px player, so the box and brief shots are zoomed in (zoom, zoomtext);
# F's drag and the click on the bookmark stay wide. A is 2.8 s shorter
# than first planned (Copy comes 3 s after the click): B and the end card
# take the time. Shots past their clip's end hold the last frame (F 1.4 s,
# C 0.8 s, D 1.25 s, E 1.3 s), all on a still box or the bar.
[[ " $CUTS " == *" 2 "* ]] && cut_video install-page 1920 <<EOF
card:title|0|3||
F-install|$F_IN|10|tr|1. Drag it to your bookmarks bar.
A-tarasoff|$A_IN|1.9|wide|2. Open a case. 3. Click it.
A-tarasoff|$(awk -v a="$A_IN" 'BEGIN{print a + 1.9}')|2.3|zoom|2. Open a case. 3. Click it.
A-tarasoff|$A_COPY|1.5|zoom|Copy it into your brief.
A-tarasoff|$A_PASTE|5.5|zoomtext|Copy it into your brief.
C-lotus|$C_IN|7|zoom|Federal circuits too.
B-brown|$B_IN|7.8|zoom|And the Supreme Court.
D-miranda|$D_IN|7|zoom|Works on CourtListener.
E-unsupported|$E_IN|7|zoom|It tells you when a page isn't supported.
card:end|0|12||
EOF

rm -rf "$WORK"
echo "frames: $OUT/frames/"
