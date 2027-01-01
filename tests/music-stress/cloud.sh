#!/usr/bin/env bash
# One already provisioned, dedicated GCE Spot worker. See CLOUD.md.
set -euo pipefail
umask 077

die() { echo "$*" >&2; exit 1; }
[[ $# == 5 || ( $# == 6 && ${6:-} == --debug ) ]] ||
  die "Usage: $0 PROJECT ZONE VM INDEX/TOTAL COUNT [--debug]"
project=$1 zone=$2 vm=$3 shard=$4 count=$5
[[ $vm =~ ^[a-z][a-z0-9-]{0,62}$ && $count =~ ^[1-9][0-9]{0,4}$ &&
   $shard =~ ^([1-9][0-9]{0,4})/([1-9][0-9]{0,4})$ ]] || die 'Invalid VM, count or shard'
index=${BASH_REMATCH[1]} total=${BASH_REMATCH[2]}
(( index <= total && total <= count && count <= 10000 )) || die 'Expected 1 <= index <= total <= count <= 10000'
revision=$(git rev-parse HEAD)
git cat-file -e "$revision:tests/music-stress/run.mjs" || die 'Commit the runner first'
[[ -z $(git status --porcelain) ]] || die 'Run from a clean commit'

batch="$shard $count ${6:-release}"
resume=
if [[ -n ${MUSIC_STRESS_RESUME:-} ]]; then
  previous=$MUSIC_STRESS_RESUME
  [[ -d $previous/results && $(head -n 1 "$previous/source.txt") == "$revision" &&
    $(sed -n '3p' "$previous/source.txt") == "$batch" ]] || die 'Expected matching revision, shard, count and debug mode'
  resume=--resume
fi

# Do not copy instance metadata (including any startup scripts) into the results.
worker=$(gcloud compute instances describe "$vm" --project="$project" --zone="$zone" --format=json |
  node -e '
    const vm = JSON.parse(require("node:fs").readFileSync(0, "utf8"))
    const s = vm.scheduling
    const limit = Number(s.maxRunDuration?.seconds)
    if (vm.status !== "RUNNING" || s.provisioningModel !== "SPOT" ||
        s.instanceTerminationAction !== "DELETE" || !(limit > 0 && limit <= 3600) ||
        vm.serviceAccounts?.length || vm.disks.length !== 1 ||
        !vm.disks[0].boot || !vm.disks[0].autoDelete)
      throw Error("Expected a running Spot VM with a <=1h DELETE limit, one disposable boot disk and no service account")
    console.log(vm.id, vm.machineType.split("/").at(-1), limit)
  ')
transport=(ssh -oBatchMode=yes -oForwardAgent=no -oStrictHostKeyChecking=yes -oConnectTimeout=15 -oServerAliveInterval=20 -oServerAliveCountMax=2)
if [[ -n ${MUSIC_STRESS_SSH_CONFIG:-} ]]; then
  [[ $MUSIC_STRESS_SSH_CONFIG =~ ^/[-a-zA-Z0-9_./]+$ ]] || die 'Use an absolute SSH config path without spaces'
  transport+=(-F "$MUSIC_STRESS_SSH_CONFIG")
fi
remote() { "${transport[@]}" "$vm" "$@"; }
id=$(remote "curl -fsS --max-time 5 --noproxy '*' -H 'Metadata-Flavor: Google' http://169.254.169.254/computeMetadata/v1/instance/id")
[[ $id == "${worker%% *}" ]] || die 'SSH destination differs from the verified instance'

mkdir -p .cache/music-stress
dest=$(mktemp -d ".cache/music-stress/$vm-$index-of-$total-XXXXXXXX")
work=music-${dest##*/}
echo "Collecting $revision shard $shard in $dest"
printf '%s\n' "$revision" "$project $zone $vm $worker" "$batch" > "$dest/source.txt"
git archive --format=tar.gz "$revision" build examples packages products tests package.json package-lock.json tsconfig.json \
  ':(exclude)packages/waterfall-core/public/audio' ':(exclude)packages/waterfall-core/public/gallery' \
  ':(exclude)packages/waterfall-core/public/minerals' ':(exclude)packages/waterfall-core/public/museum' |
  remote "umask 077 && mkdir $work && cd $work && tar xzf - && mkdir scratch"

if [[ -n $resume ]]; then
  rsync -rtz --exclude=/report.json -e "${transport[*]}" "$previous/results/" "$vm:$work/results/"
  printf 'Resumed from %s\n' "$previous" >> "$dest/source.txt"
fi

pull() {
  rsync -rtz --exclude='*.part' --exclude='firefox.json' --rsync-path='nice -n 19 rsync' --timeout=60 --prune-empty-dirs -e "${transport[*]}" "$vm:$work/results/" "$dest/results/"
}
# The remote runner stays serial. Checkpoint completed cases across Spot interruptions.
command="set -e
  umask 077
  cd $work
  export TMPDIR=\$PWD/scratch TMP=\$PWD/scratch TEMP=\$PWD/scratch
  npm ci --ignore-scripts --no-audit --no-fund
  exec node tests/music-stress/run.mjs --browsers chrome,firefox,opera --preset stress \
    --count $count --shard $shard --out results --profile $resume ${6:-}"
"${transport[@]}" -n "$vm" "$command" > "$dest/worker.log" 2>&1 &
job=$!
trap 'kill "$job" 2>/dev/null || true' EXIT
checkpoint=$((SECONDS + 20))
while kill -0 "$job" 2>/dev/null; do
  if (( SECONDS >= checkpoint )); then
    pull || echo "Checkpoint unavailable. See $dest/worker.log" >&2
    checkpoint=$((SECONDS + 20))
  fi
  sleep 1
done
status=0
wait "$job" || status=$?
trap - EXIT
tail -n 12 "$dest/worker.log"
pull || die "Final download failed. Partial results in $dest"
[[ -s $dest/results/report.json ]] || die "Incomplete shard. See $dest/worker.log"
exit "$status"
