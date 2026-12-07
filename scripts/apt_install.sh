#!/usr/bin/env bash
# Install Debian packages on a CI runner: scripts/apt_install.sh ffmpeg
#
# The runner's Ubuntu mirror (azure.archive.ubuntu.com) can trickle: on
# 2026-12-07 it sent ffmpeg's 66 MB at 45-52 kB/s twice (21 minutes, and a
# release that failed after four tries). Packages are fetched in tries of
# four minutes; apt keeps what each got and resumes it. After a try that
# did not finish, the runner's mirror is dropped and the rest comes from
# Ubuntu's own archive. Tries go on until the deadline, well inside the
# step's limit; then the packages are installed. Stopping a try is safe:
# nothing is installed until the download is whole.
#
# RV_APT_MIRRORS, RV_APT_TRY_S and RV_APT_DEADLINE_S change the mirror list,
# the try and the deadline (for the tests).
set -euo pipefail

if [ "$#" -eq 0 ]; then
  echo "usage: $0 PACKAGE..." >&2
  exit 2
fi
mirrors="${RV_APT_MIRRORS:-/etc/apt/apt-mirrors.txt}"
try_s="${RV_APT_TRY_S:-240}"
deadline_s="${RV_APT_DEADLINE_S:-2100}"
began=$SECONDS

sudo apt-get update
try=1
until sudo timeout "$try_s" apt-get install -y --no-install-recommends --download-only "$@"; do
  if (( SECONDS - began >= deadline_s )); then
    echo "the packages were not downloaded in ${deadline_s} s ($try tries)" >&2
    exit 1
  fi
  echo "download try $try stopped; trying again" >&2
  if [ -f "$mirrors" ] && grep -q 'azure\.archive\.ubuntu\.com' "$mirrors"; then
    echo "dropping the runner's mirror for Ubuntu's archive" >&2
    sudo sed -i '/azure\.archive\.ubuntu\.com/d' "$mirrors"
    sudo apt-get update
  fi
  try=$((try + 1))
done
sudo apt-get install -y --no-install-recommends "$@"
