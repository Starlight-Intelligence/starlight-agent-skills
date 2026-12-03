# Practice evaluation acceptance

Run `python3 -m unittest discover -s tests` from the skill directory.

| Scenario | Expected result |
|---|---|
| Complete synthetic two-scenario fixture | 4 matched pairs. Coached records 3/4 passes, 2/2 any-success and 1/2 all-success scenarios. |
| An ungraded attempt | Report incomplete, retain all planned denominators, exclude unmatched pair and its incomplete scenario from comparisons. |
| No graded attempts | Zero matched pairs and zero complete scenarios; leave the comparison incomplete. |
| Repeated evidence, reused attempt IDs, wrong condition assignment or mismatched plan digest | Reject the input. Each earned comparison needs an independent observation under one assigned condition. |
| A badge, view count or playtime appears in place of a Boolean rubric grade | Reject. Record it outside this experiment as contextual activity. |
| Different evidence bytes from the same gameplay take | The referee must deduplicate the single underlying event before grading; file digests alone cannot verify independence. |
| Grader saw the key before committing the marks | Document the exposure and rerun with a blinded assessor before claiming a blinded study. |
