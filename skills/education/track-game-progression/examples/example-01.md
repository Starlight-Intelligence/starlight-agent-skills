# Import a practice fixture

## Input

Use the included synthetic Steam-shaped file. Its tutorial is unlocked and its second achievement remains locked. The source provides no unlock time. The example number below is a fixture namespace.

```sh
node scripts/import.mjs steam examples/steam-fixture.json 4242
```

## Output

```json
{
  "schema": "starlight.play.v1",
  "observations": [
    {
      "source": "steam",
      "kind": "achievement",
      "title": "Complete the tutorial",
      "sourceKey": "steam:app:4242:COMPLETE_TUTORIAL"
    }
  ],
  "reviews": []
}
```

Opening the same file twice in one journal leaves a single observation. A coach wanting to assess execution should select a clip from a named drill and define the success criterion.
