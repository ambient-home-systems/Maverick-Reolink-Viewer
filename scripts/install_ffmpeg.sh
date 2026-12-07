#!/usr/bin/env bash
# Install ffmpeg on a CI runner (the real-ffmpeg tests).
#
# The Ubuntu mirror can trickle: on 2026-12-07 it sent 66 MB at 52 kB/s, so
# the step took 21 minutes and would have held a release for up to the job's
# six hours. The packages are fetched in tries of four minutes each, then
# installed. Stopping a try is safe: nothing is installed yet, and apt keeps
# what it got and resumes it.
set -euo pipefail

sudo apt-get update
for attempt in 1 2 3 4; do
  if sudo timeout 240 apt-get install -y --no-install-recommends --download-only ffmpeg; then
    break
  fi
  if [ "$attempt" = 4 ]; then
    echo "ffmpeg was not downloaded in four tries" >&2
    exit 1
  fi
  echo "download try $attempt stopped; trying again" >&2
done
sudo apt-get install -y --no-install-recommends ffmpeg
