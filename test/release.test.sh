#!/usr/bin/env bash
# Tests bin/release in temporary clones, with a bare local repository as origin
# and a stand-in gh, so nothing reaches GitHub. Run: npm run test:release
# (Not part of npm test, because bin/release runs npm test.)
# FULL=1 also runs the real npm test in the first dry run and prints its output.
set -uo pipefail
SRC=$(cd "$(dirname "$0")/.." && pwd); W=$(mktemp -d); trap 'rm -rf "$W"' EXIT
export GIT_AUTHOR_NAME=test GIT_AUTHOR_EMAIL=test@example.com GIT_COMMITTER_NAME=test GIT_COMMITTER_EMAIL=test@example.com
export GIT_CONFIG_COUNT=1 GIT_CONFIG_KEY_0=core.hooksPath GIT_CONFIG_VALUE_0=/dev/null
fails=0
ok() { if eval "$2"; then echo "  PASS  $1"; else echo "  FAIL  $1"; fails=$((fails + 1)); tail -15 "$W/log" | sed 's/^/        /'; fi; }

# The stand-in gh writes down each call. Its merge happens in the bare origin.
mkdir "$W/fake"; cat > "$W/fake/gh" <<'GH'
#!/usr/bin/env bash
echo "gh $*" >> "$GH_LOG"
case "$1 $2" in
  "pr create") echo https://github.test/pull/9 ;;
  "pr checks") [ -z "${GH_CHECK_FAILS:-}" ] || { echo "tests fail"; exit 1; } ;;
  "pr merge") [ -z "${GH_MERGE_FAILS:-}" ] || { echo "merge refused"; exit 1; }
    t=$(mktemp -d); git clone -q "$GH_ORIGIN" "$t" && cd "$t" && git merge -q --no-ff -m "Merge pull request #9" "origin/$(git for-each-ref --format='%(refname:lstrip=3)' 'refs/remotes/origin/release-*')" && git push -q origin HEAD; rm -rf "$t" ;;
  "pr view") git -C "$GH_ORIGIN" rev-parse HEAD ;;
esac
GH
chmod +x "$W/fake/gh"; export PATH="$W/fake:$PATH"

# A fresh clone of this worktree's files on the default branch. npm test is a stub unless told otherwise.
n=0
fresh() {
  n=$((n + 1)); R=$W/$n; export GH_LOG=$W/$n.gh GH_ORIGIN=$W/$n.git; : > "$GH_LOG"
  mkdir "$R"; (cd "$SRC" && git ls-files -co --exclude-standard -z | xargs -0 tar cf - ) | tar xf - -C "$R"
  cd "$R" || exit 1; git init -q -b master
  # An entry of its own: just after a release, "Unreleased" is empty.
  awk '/^## /{on = ($0 == "## Unreleased"); print; if (on) print "\n- Something to release.\n"; next} !on' CHANGELOG.md > "$W/changelog"; cat "$W/changelog" > CHANGELOG.md
  [ "${1:-}" = real ] || sed -i 's/"test": "node[^"]*"/"test": "true"/' package.json
  git add -A; git commit -qm start; git clone -q --bare . "$GH_ORIGIN"; git remote add origin "$GH_ORIGIN"; git fetch -q; git branch -qu origin/master
  START=$(git rev-parse HEAD)
}
rel() { bin/release "$@" > "$W/log" 2>&1; code=$?; }
commit() { git add -A; git commit -qm "$1"; git push -q origin master; START=$(git rev-parse HEAD); }
untouched='[ -z "$(git status --porcelain)" ] && [ "$(git rev-parse HEAD)" = "$START" ] && [ "$(git branch --show-current)" = master ] && [ "$(git branch | wc -l)" = 1 ]'
stops() { ok "$1" "[ $code != 0 ] && grep -q \"$2\" \"$W/log\" && $untouched && ! grep -q 'pr create' \"$GH_LOG\""; }
Z=docs/store/edge/sectionmark-edge
NEXT=$(sed -n 's/^  "version": *"\([^"]*\)".*/\1/p' "$SRC/package.json" | awk -F. '{print $1"."$2+1".0"}')
NOW=$(sed -n 's/^  "version": *"\([^"]*\)".*/\1/p' "$SRC/package.json")

if [ -n "${FULL:-}" ]; then fresh real; else fresh; fi
rel --dry-run "$NEXT"
[ -z "${FULL:-}" ] || sed "s#$R#<repo>#g" "$W/log"
ok "dry run finishes, and the checkout is as it was" "[ $code = 0 ] && $untouched && [ -f $Z-$NOW.zip ] && [ ! -e $Z-$NEXT.zip ] && [ -f dist/sectionmark-edge-$NEXT.zip ]"
ok "dry run calls gh for nothing and pushes nothing" "[ ! -s \"$GH_LOG\" ] && [ \$(git ls-remote origin | grep -c refs/heads) = 1 ]"
ok "the store text is printed as it is in the files" "grep -qF \"\$(grep -m1 '^Sectionmark logs legal' docs/store/edge/privacy-answers.md)\" \"$W/log\" && grep -q 'Log every case the moment' \"$W/log\" && grep -q 'No account or sign-in is needed' \"$W/log\""
ok "Owen's decisions are questions, not text to paste" "sed -n '/^1\. Decide/,/^2\. /p' \"$W/log\" | grep -q 'Submit now or wait' && sed -n '/^4\. /,\$p' \"$W/log\" | grep -vq 'OWEN:'"
[ -z "${FULL:-}" ] || { sed -i 's/"test": "node[^"]*"/"test": "true"/' package.json; commit stub; } # the real tests once is enough

DAY=$(date +%F); rel "$NEXT"; DAYS="$DAY|$(date +%F)" # both, in case midnight passes
M=$(git rev-parse HEAD)
ok "release: bumped everywhere, merged, tidied up" "[ $code = 0 ] && [ -z \"\$(git status --porcelain)\" ] && [ \"\$(git branch | wc -l)\" = 1 ] && grep -q '\"version\": \"$NEXT\"' extension/manifest.json && grep -q 'version-$NEXT-blue' README.md && grep -q '^Version $NEXT\.' README.md && grep -q 'sectionmark-edge-$NEXT.zip' docs/store/edge/checklist.md && [ \$(git ls-remote --heads origin | wc -l) = 1 ]"
ok "release: only the new zip is in git" "[ \"\$(git ls-files docs/store/edge | grep zip)\" = $Z-$NEXT.zip ]"
ok "release: the changelog has a dated section and an empty Unreleased" "sed -n '/^## /p' CHANGELOG.md | head -2 | paste -sd' ' | grep -qE '^## Unreleased ## $NEXT \(($DAYS)\)\$' && grep -A2 '^## Unreleased' CHANGELOG.md | grep -q '^## $NEXT'"
ok "release: the tag command has the merge commit, and no tag was made" "grep -q 'git tag v$NEXT $M && git push origin v$NEXT' \"$W/log\" && [ -z \"\$(git tag)\$(git ls-remote --tags origin)\" ]"
rel "$NEXT"
ok "run again: prints the steps without a second pull request" "[ $code = 0 ] && [ -z \"\$(git status --porcelain)\" ] && grep -q 'git tag v$NEXT' \"$W/log\" && [ \$(grep -c 'pr create' \"$GH_LOG\") = 1 ]"

git tag "v$NEXT"; git push -q origin "v$NEXT"; START=$(git rev-parse HEAD); : > "$GH_LOG"
rel "$NEXT"; stops "a tag that exists" "already tagged"
rel --dry-run "${NEXT%.0}.1"; stops "an empty Unreleased" "Nothing to release"
sed -i 's/^## Unreleased$/&\n\n- Something new./' CHANGELOG.md; sed -i 's/"storage"/"storage", "tabs"/' extension/manifest.json; sed -i 's/^law student$/law students/' docs/store/edge/listing.md; commit more
rel --dry-run "${NEXT%.0}.1"
ok "since a tag: a new permission comes first, and changed fields are marked" "[ $code = 0 ] && grep -q 'FIRST: this version asks for a new permission: tabs' \"$W/log\" && grep -q 'Search terms (CHANGED since v$NEXT)' \"$W/log\" && grep -q 'Description (same as v$NEXT)' \"$W/log\""

fresh; OLD=$(sed -n '/^## '"$NOW"'/,$p' CHANGELOG.md | grep -m1 '^- ')
rel "$NOW"
ok "the present version, never tagged: its entries are added and it merges" "[ $code = 0 ] && [ -z \"\$(git status --porcelain)\" ] && [ \$(grep -c '^## $NOW' CHANGELOG.md) = 1 ] && grep -qF -- \"\$OLD\" CHANGELOG.md && [ -z \"\$(sed -n '/^## Unreleased/,/^## $NOW/p' CHANGELOG.md | grep '^- ')\" ] && grep -q 'pr merge' \"$GH_LOG\" && grep -q 'git tag v$NOW ' \"$W/log\""

fresh; rel 0.0.9; stops "a lower version" "lower than the present version"
for v in 1.4 v1.4.0 1.4.0.1 1.04.0 'x'; do rel "$v"; stops "not a version: $v" "isn't a version like"; done
rel; ok "no version: shows the usage" "[ $code = 2 ] && grep -q Usage \"$W/log\""
echo x >> README.md; rel "$NEXT"; ok "uncommitted changes" "[ $code != 0 ] && grep -q 'uncommitted changes' \"$W/log\" && [ \"\$(git status --porcelain)\" = ' M README.md' ]"; git checkout -q README.md
git switch -qc other; rel "$NEXT"; ok "the wrong branch" "[ $code != 0 ] && grep -q 'Releases are made from master' \"$W/log\" && [ \"\$(git branch --show-current)\" = other ]"; git switch -q master; git branch -qD other
sed -i 's/"test": "true"/"test": "echo BROKEN; false"/' package.json; commit broken
rel "$NEXT"; stops "a failing test, with its output, and the old zip is back" "BROKEN"

fresh
sed -i 's|run "node tools/build-edge.js" node tools/build-edge.js|&; (cd test \&\& zip -q "../$EDGE/sectionmark-edge-$VERSION.zip" edge-build.test.js)|' bin/release; commit extra
rel "$NEXT"; stops "an unexpected file in the package" "files it shouldn't: edge-build.test.js"
fresh; echo 'x' > extension/src/new.js; commit forgot # build-edge.js doesn't list it
rel "$NEXT"; stops "a file missing from the package" "missing: src/new.js"
fresh; sed -i 's/^\*\*scripting\*\*$/**scripts**/' docs/store/edge/privacy-answers.md; commit renamed; rel "$NEXT"; stops "a store field that has gone" "has no .Permission justification > scripting"
fresh; sed -i 's/"version": "[^"]*"/"version": "9.9.9"/' package.json; commit differ; rel 10.0.0; stops "versions that disagree" "don't agree"
fresh; PLAYWRIGHT_BROWSERS_PATH=$W/none rel "$NEXT"; stops "no browser for the tests: says how to get it" "npx playwright install chromium"

fresh; sed -i 's/"test": "true"/"test": "sleep 30"/' package.json; commit slow
bin/release "$NEXT" > "$W/log" 2>&1 & p=$!
until pgrep -P $p -f 'npm test' > /dev/null || ! kill -0 $p 2> /dev/null; do sleep 0.2; done; kill -TERM $p; pkill -TERM -P $p 2> /dev/null; wait $p; code=$?
stops "interrupted during the tests" "edits are undone"

fresh; echo 'on: pull_request' > .github/workflows/t.yml; commit ci
GH_CHECK_FAILS=1 rel "$NEXT"
ok "a failed check: not merged, and the pull request's link is given" "[ $code != 0 ] && grep -q 'open and not merged.*pull/9' \"$W/log\" && ! grep -q 'pr merge' \"$GH_LOG\" && [ \"\$(git branch --show-current)\" = master ] && [ -z \"\$(git status --porcelain)\" ]"
rel "$NEXT"; ok "then: refuses while that branch is open" "[ $code != 0 ] && grep -q 'already on GitHub' \"$W/log\""
fresh; GH_MERGE_FAILS=1 rel "$NEXT"
ok "a refused merge says the pull request is open" "[ $code != 0 ] && grep -q 'merge refused' \"$W/log\" && grep -q 'open and not merged.*pull/9' \"$W/log\""

[ $fails = 0 ] && echo "All passed." || { echo "$fails failed."; exit 1; }
