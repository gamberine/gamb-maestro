"""Run official checks on one manuscript revision and write evidence to a fresh directory."""
import argparse
import hashlib
import json
from pathlib import Path
import subprocess
import tempfile


def check(command, log):
    try:
        result = subprocess.run(command, capture_output=True, text=True, timeout=240)
    except (OSError, subprocess.TimeoutExpired) as error:
        log.write_text(str(error), encoding="utf-8")
        return "pending"
    log.write_text(result.stdout + result.stderr, encoding="utf-8")
    return "passed" if result.returncode == 0 else "failed"


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("epub", type=Path)
    parser.add_argument("pdf", type=Path)
    parser.add_argument("--epubcheck-jar", type=Path)
    parser.add_argument("--ace", default="ace")
    parser.add_argument("--proofs", type=Path, help="JSON de revisão manual por hash")
    args = parser.parse_args()
    epub, pdf = args.epub.resolve(strict=True), args.pdf.resolve(strict=True)
    hashes = {kind: hashlib.sha256(file.read_bytes()).hexdigest() for kind, file in [("epub", epub), ("pdf", pdf)]}
    out = Path(tempfile.mkdtemp(prefix="qa-", dir=epub.parent))
    validator = ["java", "-jar", str(args.epubcheck_jar)] if args.epubcheck_jar else ["epubcheck"]
    checks = {"epubcheck": check([*validator, str(epub)], out / "epubcheck.log")}
    checks["ace"] = check([args.ace, "-o", str(out / "ace"), str(epub)], out / "ace.log")
    if not (out / "ace" / "report.json").exists():
        checks["ace"] = "pending"
    elif checks["ace"] == "passed":
        report = out / "ace" / "report.json"
        outcome = json.loads(report.read_text(encoding="utf-8")).get("earl:result", {}) if report.exists() else {}
        checks["ace"] = {"pass": "passed", "fail": "failed", "earl:passed": "passed", "earl:failed": "failed"}.get(outcome.get("earl:outcome"), "pending")
    checks["pdf-render"] = check(["pdftoppm", "-png", "-r", "110", str(pdf), str(out / "page")], out / "pdf.log")
    proofs = json.loads(args.proofs.read_text(encoding="utf-8")) if args.proofs else {}
    for gate, kind in [("kindle-previewer", "epub"), ("epub-reading", "epub"), ("pdf-visual", "pdf")]:
        proof = proofs.get(gate, {})
        checks[gate] = "pending"
        if proof.get("sha256") == hashes[kind] and proof.get("observations") and proof.get("tool"):
            if proof.get("status") in ("passed", "failed"):
                checks[gate] = proof["status"]
    summary = {"sha256": hashes, "checks": checks, "proofs": proofs}
    (out / "result.json").write_text(json.dumps(summary, indent=2, ensure_ascii=False), encoding="utf-8")
    print(out / "result.json")
    return 1 if "failed" in checks.values() else 2 if "pending" in checks.values() else 0


if __name__ == "__main__":
    raise SystemExit(main())
