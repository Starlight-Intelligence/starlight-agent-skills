# Passport provider imports

[Stay A Little](suno-stay-a-little.json) is a real, replayable Suno metadata import. An authorized `library_list` call with `visibility=public` and `limit=1` returned the completed song from the signed-in account’s My Songs collection on 4 December 2026. The response identified the creator handle `frankx` and creation time `2026-11-30T23:56:40.624Z`. The fixture contains the public source ID, title, attribution, status, visibility, creation time and song link. No media or generated text was copied. A local file replay has user-declared provenance. The connector read is recorded here as engineering evidence. Song plan at creation and commercial licensing remain unverified. [Original song](https://suno.com/song/1346ee88-26d9-4d48-9178-60d604576b27) · [Suno rights by plan at creation](https://help.suno.com/en/articles/2416769)

## Import contract

Choose a JSON file containing one envelope. `record` carries a provider response or a selected item. `selection` identifies one record when the result contains several. Each invocation yields one private reference. Titles and creator handles are provider labels supplied by the file holder. No adapter assigns XP, proves identity, transfers ownership, grants commercial use, or carries an access token. The UI may expose the source link only when the adapter can retain a stable URL without a sharing capability. Keep rights evidence and independent acceptance in their respective stores.

```json
{
  "provider": "suno",
  "record": {
    "id": "1346ee88-26d9-4d48-9178-60d604576b27",
    "title": "Stay A Little",
    "status": "complete",
    "handle": "frankx"
  }
}
```

| Provider | Authorized source and selection | Private fields discarded |
| --- | --- | --- |
| Suno | Official account MCP `library_list` with `library:read`. Pass one finished song or select a song ID from `items`. | Lyrics, prompts, media, thumbnail URLs, cursors and account statistics. |
| Higgsfield | Workspace MCP `list_project_assets`. Supply the response’s workspace/project IDs and select a placement ID. For a single item supply projectId in the selector. The source key carries workspace, project, placement and item IDs. [Integration](https://higgsfield.ai/enterprise-help-center/platform/integrations) | Signed downloads, prompt, model, folder membership and timestamps. |
| GitHub | The passport core imports public commit metadata from the official REST endpoint and checks the repository, SHA and canonical URL. User-provided files retain their own evidence origin. [Get a commit](https://docs.github.com/en/rest/commits/commits#get-a-commit) | Diffs, content, author email and tokens. |
| Steam | Enter a successful Valve response in `record`, preferably with numeric `selection.appId`. Select the canonical observation sourceKey as `selection.id` when several unlocks are present. Existing `starlight.play.v1` journal observations are also accepted. [Steamworks](https://partner.steamgames.com/doc/webapi/ISteamUserStats#GetPlayerAchievements) | Steam ID, account key, locked achievements, timing and unselected entries. |
| ChatGPT | In an eligible account export, choose the conversation object from the exported JSON. An array requires one conversation UUID in `selection.id` when it has several entries. The returned source opens the private conversation for an authorized viewer. [Export availability](https://help.openai.com/en/articles/7260999-exporting-your-chatgpt-history-and-data) | Conversation body and messages, other records, conversation tree, attachments, sharing information and account details. |
| Figma | Official `GET /v1/files/:key` response containing file name and version, with the original request’s key in `selection.fileKey`. File revision participates in identity. Its source link opens the file. [File API](https://developers.figma.com/docs/rest-api/file-endpoints/) | Nodes, asset URLs, comments, thumbnails and ACLs. |
| Canva | Official design response (`design` object), single design or `items` result with selection by design ID. A tokenless exact view link can pass through. [OAuth design metadata](https://www.canva.dev/docs/apps/rest-apis/reference/designs/list-designs/) | Share-token URLs, thumbnails, team/user IDs, content and presenter notes. |

The adapters parse authorized data supplied by the user. Account connectors need their own per-user grants in each host. This client neither requests credentials nor background-syncs external libraries. Commercial, public display and derivative-use decisions require evidence separate from source availability.

## Integration and verification

Load `adapters.js` before the passport core. For raw Valve responses register the canonical `parseSteamAchievements` from the existing Gaming Passport. A published build under `/nexus/providers/` can load `steam.mjs` as a module to bind its sibling `/gaming/parse.mjs`. Journal observations work without this binding. Run `node --test path/to/providers/adapters.test.mjs` from the owning repository root. The Steam case exercises the existing parser. The other cases verify the Suno sample, single-record selection, redaction, ambiguous input and identifier handling.
