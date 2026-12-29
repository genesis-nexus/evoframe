"""Package the local tools as a Claude Desktop extension. Run after node bin/build.js."""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
import json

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
        {"name": "evoframe_export", "description": "Write a local player and a replay file."}
    ]
}
paths = ["bin/mcp.js", "bin/assistant.js", "LICENSE", "package.json", "dist/index.html"]
paths += ["src/"+s+".js" for s in ["engine","scenario","comparison","environment","model","companion","activities","director","disasters"]]
out = root / "dist" / ("Evoframe-"+version+".mcpb")
with ZipFile(out, "w", ZIP_DEFLATED) as z:
    z.writestr("manifest.json",json.dumps(manifest, indent=2))
    for f in paths:
        z.write(root / f, f)
print("Built",out.name)
