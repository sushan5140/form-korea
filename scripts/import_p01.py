"""Import the frozen FORM P0.1 snapshot locally; never publish it to Git."""
import hashlib
import shutil
import subprocess
import sys
import tempfile
import zipfile
from pathlib import Path, PurePosixPath

ROOT = Path(__file__).resolve().parents[1]
EXPECTED = "f2fa47c8426f6979298620319ef7264b1e4bb6ac59cbedd45a1141e5cf998527"

def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()

def main():
    if len(sys.argv) != 2:
        raise SystemExit("Usage: python scripts/import_p01.py PATH_TO_FORM_KOREA_P01.zip")
    archive = Path(sys.argv[1]).resolve(strict=True)
    dest = ROOT / "release"
    if dest.exists():
        raise SystemExit("release/ already exists. Preserve it or move it aside before importing.")
    if sha(archive) != EXPECTED:
        raise SystemExit("Frozen P0.1 ZIP checksum mismatch; import refused.")
    with tempfile.TemporaryDirectory(dir=ROOT, prefix=".form-import-") as tmp:
        stage = Path(tmp) / "release"
        stage.mkdir()
        with zipfile.ZipFile(archive) as z:
            names = z.namelist()
            if len(names) != 110 or len(set(names)) != len(names) or z.testzip():
                raise ValueError("Unexpected archive contents or CRC failure")
            for info in z.infolist():
                path = PurePosixPath(info.filename)
                if path.is_absolute() or ".." in path.parts or "\\" in info.filename or ":" in info.filename:
                    raise ValueError("Unsafe archive path")
                if (info.external_attr >> 16) & 0o170000 == 0o120000:
                    raise ValueError("Symlinks are not allowed")
            z.extractall(stage)
        manifest = {}
        for line in (stage / "MANIFEST.sha256").read_text("utf-8").splitlines():
            digest, name = line.split("  ", 1)
            path = PurePosixPath(name)
            if path.is_absolute() or ".." in path.parts or "\\" in name or ":" in name or name in manifest:
                raise ValueError("Unsafe or duplicate manifest path")
            manifest[name] = digest
            if sha(stage / name) != digest:
                raise ValueError("Manifest mismatch: " + name)
        actual = {p.relative_to(stage).as_posix() for p in stage.rglob("*") if p.is_file()}
        if actual != set(manifest) | {"MANIFEST.sha256"}:
            raise ValueError("Manifest does not cover the entire release")
        subprocess.run([sys.executable, str(stage / "scripts/check_release.py")], cwd=stage, check=True)
        shutil.move(str(stage), str(dest))
    print("Verified P0.1 imported to", dest)

if __name__ == "__main__":
    main()
