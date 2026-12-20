"""Package the extension and the source tree after npm run build."""
from pathlib import Path
import json
from zipfile import ZipFile, ZIP_DEFLATED

base = Path(__file__).resolve().parents[1]
extension = base / "extension"
dist = base / "dist"
dist.mkdir(exist_ok=True)
version = json.loads((extension / "manifest.json").read_text())["version"]
prefix = "LKNZMZD-BugFlow-" + version

def pack(kind, files, root):
    name = dist / (prefix + "-" + kind + ".zip")
    with ZipFile(name, "w", compression=ZIP_DEFLATED, compresslevel=9) as archive:
        for path in sorted(files):
            if path.is_file():
                relative = path.relative_to(root).as_posix()
                archive.write(path, relative if kind == "Chrome" else "LKNZMZD-BUGFLOW/" + relative)
    with ZipFile(name) as check:
        assert check.testzip() is None
        if kind == "Chrome":
            assert "manifest.json" in check.namelist()
    print(name.name, name.stat().st_size)


source = [base / f for f in ("package.json", "package-lock.json", "wrangler.jsonc", "README.md", ".gitignore", ".prettierignore")]
for folder in ("extension", "web", "docs", "scripts", "src", "tests", ".github"):
    source.extend((base / folder).rglob("*"))
pack("Source", source, base)
