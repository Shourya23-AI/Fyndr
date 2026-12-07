# api-keys

Put your AI API keys in **`keys.txt`**, one per line. Add as many as you want.

The career guide uses the **first** key until the provider says it is out of quota, then switches to the **second**, then the third, and so on.
When a key's wait is over it is used again (first in the list first). If every key is used up, students see "The guide is busy right now".

```
gsk_first_key_here    # a note after # is fine
gsk_second_key_here
gsk_third_key_here
```

## Where it works

| Where the site runs | How to give it the keys |
|---|---|
| Your computer, or a server with `node server.js` | `api-keys/keys.txt` (re-read when you save it: no restart needed) |
| **Vercel** (your live site) | Vercel > Settings > Environment Variables > `AI_API_KEYS` = all keys separated by commas, then Redeploy. Vercel cannot read this file because it is not on GitHub. |
| Render | Environment tab > `AI_API_KEYS` (same format) |
| Docker | `docker run -v $(pwd)/api-keys:/app/api-keys ...` or `-e AI_API_KEYS=...` |

`AI_API_KEY` (one key) still works, and is used first.

## Keep keys private
- `keys.txt` is in `.gitignore`, `.dockerignore` and `.vercelignore`. **Do not upload it to GitHub** (not even by drag and drop on the website, which ignores `.gitignore`).
- A key that reaches GitHub is found by bots within minutes and Groq switches it off.
- If that happens, make a new key and delete the old one.
- Keys are never shown on any page. The server log shows only the last 4 characters (for example `…a1b2`).

## Good to know
- All keys must work with the same provider (`AI_BASE_URL`, Groq by default) and model (`AI_MODEL`).
- Several free accounts from one person may break the provider's rules. Check Groq's terms before you rely on it.
- The daily allowance (`ASSISTANT_DAILY`) is 700 per key unless you set it yourself.
- A key the provider rejects (wrong or revoked) is skipped, and the server log says so.
