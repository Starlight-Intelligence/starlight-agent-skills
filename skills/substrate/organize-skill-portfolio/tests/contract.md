# Contract tests

From the skill directory run `python3 -m unittest discover -s tests -p 'test_inventory.py'`.

- The same local commits in either input order produce identical output.
- Equal descriptor bytes are grouped; divergent same-name descriptors are retained separately.
- The CLI ignores untracked files, working-tree changes and symlinks. Configuration and prompt contents stay absent from output.
- Ambiguous aliases or checkout paths fail without producing a partial report.
- Review the worked example for source authority, divergent helpers, unknown Hermes compatibility and the customer's private projection.
