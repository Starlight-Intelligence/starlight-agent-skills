# Gemini CLI

Gemini CLI discovers workspace skills in `.agents/skills/` and `.gemini/skills/`. A workspace can share its existing `.agents/skills/` installation with Codex. Keep the complete skill directory so relative references resolve.

For example, from a product workspace containing the checked-out skill library:

```sh
mkdir -p .agents/skills
cp -R starlight-agent-skills/skills/coding/starlight-design-review .agents/skills/
gemini skills list
```

Record the resolved skill name, checkout revision and host version. In an existing session use `/skills reload` and `/skills list` to verify discovery. For this repository, `GEMINI.md` imports the same `AGENTS.md` contract that Codex reads. Inspect `/memory show` for loaded project instructions. A host that only exposes ADK can still provide the skill content and its supporting resources explicitly.

[Gemini CLI skill discovery](https://geminicli.com/docs/cli/skills/) · [Project context imports](https://geminicli.com/docs/cli/gemini-md/)
