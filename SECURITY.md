# Security policy

## Supported versions

Fixes go to the current `main` branch. Older commits and builds do not receive them, so update before you report a problem.

## Report a vulnerability

Please do not open a public issue for a vulnerability. Use [Report a vulnerability](https://github.com/genesis-nexus/evoframe/security/advisories/new) on the repository's **Security** tab, which only the maintainers can read. If that form is not available, open an issue that asks for a private contact and leaves out every detail of the problem.

Include the commit, the steps or a small file that shows the problem, and what an attacker gains. Use synthetic data, and never send a real API key or a private run.

A maintainer will reply on the report, agree on a date to publish with you, and credit you unless you prefer otherwise.

## What Evoframe protects

| Boundary | What should hold |
| --- | --- |
| Opening a run or trace | A file from someone else is data. It cannot run code, reach the network or change files. |
| Model replies | A reply is parsed as JSON, checked against limits and never executed. |
| API keys | They stay in tab memory or the environment. They never enter a run, a shared link, an export, a cache file or a log. |
| Local server | It listens on `127.0.0.1` and serves only the built player. It passes a question to your AI plan only when that player asks. |
| Assistant tools | They write only to a new folder in `~/Evoframe-Runs`, and run no commands. |
| Exported movies | They play offline. Their content policy blocks network requests. |

A way around any of these is a vulnerability.

## Out of scope

- What a model provider does with the text that you send to it
- Files that you choose to overwrite or publish yourself
- Attacks that need control of your computer, your browser or the command behind `EVOFRAME_CLAUDE_BIN` or `EVOFRAME_CODEX_BIN`
- Simulation results that differ from the real world, which are illustrative by design
