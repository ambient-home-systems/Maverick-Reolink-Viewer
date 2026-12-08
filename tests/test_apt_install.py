"""scripts/apt_install.sh: CI's package installs when the mirror trickles."""

from __future__ import annotations

import os
from pathlib import Path
import shutil
import subprocess

import pytest

ROOT = Path(__file__).resolve().parent.parent
SCRIPT = ROOT / "scripts" / "apt_install.sh"
RUNNER_MIRRORS = (
    "http://azure.archive.ubuntu.com/ubuntu/\tpriority:1\n"
    "https://archive.ubuntu.com/ubuntu/\tpriority:2\n"
    "https://security.ubuntu.com/ubuntu/\tpriority:3\n"
)

pytestmark = pytest.mark.skipif(
    shutil.which("bash") is None or shutil.which("timeout") is None,
    reason="needs bash and coreutils' timeout",
)


def run(
    tmp_path: Path, slow_tries: int, deadline_s: int = 30
) -> tuple[int, str, list[str]]:
    """Run the script with an apt-get whose first ``slow_tries`` downloads stall.

    Returns its exit code, what it said and the apt-get calls.
    """
    stubs = tmp_path / "bin"
    stubs.mkdir()
    (stubs / "sudo").write_text('#!/usr/bin/env bash\nexec "$@"\n')
    (stubs / "apt-get").write_text(
        "#!/usr/bin/env bash\n"
        'echo "$*" >> "$RV_TEST_LOG"\n'
        'if [[ " $* " == *" --download-only "* ]]; then\n'
        '  n=$(( $(cat "$RV_TEST_COUNT" 2>/dev/null || echo 0) + 1 ))\n'
        '  echo "$n" > "$RV_TEST_COUNT"\n'
        "  if (( n <= RV_TEST_SLOW )); then exec sleep 30; fi\n"
        "fi\n"
    )
    for stub in stubs.iterdir():
        stub.chmod(0o755)
    mirrors = tmp_path / "apt-mirrors.txt"
    mirrors.write_text(RUNNER_MIRRORS)
    log = tmp_path / "calls"
    env = {
        **os.environ,
        "PATH": f"{stubs}{os.pathsep}{os.environ['PATH']}",
        "RV_APT_MIRRORS": str(mirrors),
        "RV_APT_TRY_S": "1",
        "RV_APT_DEADLINE_S": str(deadline_s),
        "RV_TEST_LOG": str(log),
        "RV_TEST_COUNT": str(tmp_path / "count"),
        "RV_TEST_SLOW": str(slow_tries),
    }
    done = subprocess.run(
        ["bash", str(SCRIPT), "ffmpeg"],
        env=env,
        capture_output=True,
        text=True,
        timeout=60,
        check=False,
    )
    calls = log.read_text().splitlines() if log.exists() else []
    return done.returncode, done.stderr, calls


INSTALL = "install -y --no-install-recommends ffmpeg"
DOWNLOAD = "install -y --no-install-recommends --download-only ffmpeg"


def test_a_quick_mirror_downloads_once_then_installs(tmp_path: Path) -> None:
    code, said, calls = run(tmp_path, slow_tries=0)
    assert code == 0, said
    assert calls == ["update", DOWNLOAD, INSTALL]
    # The runner's mirror is kept.
    assert (tmp_path / "apt-mirrors.txt").read_text() == RUNNER_MIRRORS


def test_a_slow_mirror_is_dropped_and_the_download_resumed(tmp_path: Path) -> None:
    """A try that does not finish is stopped; the rest from Ubuntu's archive."""
    code, said, calls = run(tmp_path, slow_tries=2)
    assert code == 0, said
    # Dropped once (then updated), tried again until whole, then installed.
    assert calls == ["update", DOWNLOAD, "update", DOWNLOAD, DOWNLOAD, INSTALL]
    assert "download try 1 stopped" in said
    assert "download try 2 stopped" in said
    assert (tmp_path / "apt-mirrors.txt").read_text() == (
        "https://archive.ubuntu.com/ubuntu/\tpriority:2\n"
        "https://security.ubuntu.com/ubuntu/\tpriority:3\n"
    )


def test_it_gives_up_at_the_deadline_without_installing(tmp_path: Path) -> None:
    """Tried again until the deadline, then stopped.

    Bash's SECONDS counts whole seconds, so a 1 s try can read as 2 (the
    release run of v0.73.2 met that with a 2 s deadline). With 4, a second
    try comes even on a runner slow enough to take nearly 3 s over the first.
    """
    code, said, calls = run(tmp_path, slow_tries=99, deadline_s=4)
    assert code == 1
    assert "were not downloaded in 4 s" in said
    assert INSTALL not in calls
    assert calls.count(DOWNLOAD) >= 2


def test_it_asks_for_packages(tmp_path: Path) -> None:
    done = subprocess.run(
        ["bash", str(SCRIPT)], capture_output=True, text=True, check=False
    )
    assert done.returncode == 2
    assert "usage" in done.stderr
