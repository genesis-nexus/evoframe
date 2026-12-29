"""Package the local tools as a Claude Desktop extension. Run after node bin/build.js."""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
import json, re, subprocess, sys, tempfile

root = Path(__file__).resolve().parents[1]
version = json.loads((root / "package.json").read_text())["version"]
manifest = {
    "manifest_version": "0.3",
    "name": "evoframe",
    "version": version,
    "display_name": "Evoframe",
    "description": "Run a local simulation, decide how to allocate resources and save a replayable isometric film.",
    "long_description": "Compare a strategy you devise in chat with a local baseline. The preview tool calculates outcomes in memory. The export tool creates a fresh folder under ~/Evoframe-Runs containing Watch.html and Replay.json. Both files include the scenario. The tools use no API keys and make no network requests.",
    "author": {"name": "Evoframe contributors"},
    "license": "MIT",
    "server": {"type": "node", "entry_point": "bin/mcp.js", "mcp_config": {
        "command": "node", "args": ["${__dirname}/bin/mcp.js"]
    }},
    "tools": [
        {"name": "evoframe_simulate", "description": "Review results and make another decision."},
        {"name": "evoframe_export", "description": "Write a local player and a replay file."},
        {"name": "evoframe_long_run", "description": "Run hundreds or thousands of generations and decide only at key moments."},
        {"name": "evoframe_long_export", "description": "Write a local player and a replay file for a long run."}
    ]
}
# Follow relative imports from the server so a new module can never be left out.
def modules(entry):
    seen, todo = set(), [entry]
    while todo:
        f = todo.pop()
        if f in seen:
            continue
        seen.add(f)
        for spec in re.findall(r"""\bfrom\s+['"](\.{1,2}/[^'"]+)['"]""", (root / f).read_text()):
            todo.append((Path(f).parent / spec).as_posix() if not spec.startswith("../") else
                        str((root / f).parent.joinpath(spec).resolve().relative_to(root)))
    return sorted(str(Path(p)) for p in seen)

paths = modules("bin/mcp.js") + ["LICENSE", "package.json", "dist/index.html"]
out = root / "dist" / ("Evoframe-"+version+".mcpb")
with ZipFile(out, "w", ZIP_DEFLATED) as z:
    z.writestr("manifest.json",json.dumps(manifest, indent=2))
    for f in paths:
        z.write(root / f, f)

# Start the packaged server on its own and list its tools, so a broken package fails here.
with tempfile.TemporaryDirectory() as tmp:
    ZipFile(out).extractall(tmp)
    hello = {"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2025-06-18","capabilities":{},"clientInfo":{"name":"package-check","version":"1"}}}
    ask = {"jsonrpc":"2.0","id":2,"method":"tools/list","params":{}}
    run = subprocess.run(["node", str(Path(tmp, "bin", "mcp.js"))], input=json.dumps(hello)+"\n"+json.dumps(ask)+"\n",
                         capture_output=True, text=True, timeout=60)
    replies = [json.loads(l) for l in run.stdout.splitlines() if l.strip()]
    names = [t["name"] for r in replies if r.get("id") == 2 for t in r["result"]["tools"]]
    if run.returncode or names != [t["name"] for t in manifest["tools"]]:
        sys.exit("The packaged server did not start:\n" + run.stderr[-2000:])
print("Built", out.name, "with", len(paths), "files")
