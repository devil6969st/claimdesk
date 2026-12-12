# Greeting

- Session: `ses_da1bcf373ffegwAVw3k6LFqEaz`
- Started: 2026-12-10 10:13:02 (local time)
- Last activity: 2026-12-12 11:17:02
- Agent: `build` · model: `opencode/big-pickle`
- Directory: `C:/Users/shank/OneDrive/Documents/Default Project`
- Messages: 23

> Exported unedited from the local OpenCode session store. Messages appear in their stored order; reasoning and tool output are collapsed for reading only.

---

### [5] USER · 10:13:02

hello


### [8] ASSISTANT · 10:13:02
Hey! What are we working on today?


### [14] IDLE · 10:13:04

### [18] USER · 10:13:14

what ai are you using?


### [19] ASSISTANT · 10:13:14
<details><summary>Reasoning</summary>

The user asks what AI I'm using. Per my system prompt: Model Name: Big Pickle, Provider ID: opencode, Model ID: big-pickle. Be honest and concise.

</details>

I'm running as **Big Pickle** (model ID `big-pickle`), served through OpenCode's own provider. That's the label the harness gives my underlying model — OpenCode doesn't expose the vendor-level details of what's behind it beyond that.

Anything you want to dig into in this project?


### [27] IDLE · 10:13:17

### [31] USER · 10:13:52

are there any usage limits for this big pickle model


### [32] ASSISTANT · 10:13:52
<details><summary>Reasoning</summary>

The user asks about usage limits for the "big pickle" model. I don't actually know. I should be honest. Maybe I could check OpenCode docs? The opencode skill covers OpenCode questions. But this is about usage limits on a model — could check opencode docs via webfetch. Let me just be honest first, and maybe do a quick check.

Let me think: is it worth searching? The user asks a factual question about the current product. I could try fetching opencode.ai/docs. But I'm not certain the model "big-pickle" is publicly documented — it might be a hidden/free model for this harness. Honestly, saying "I don't have visibility into rate limits" is the right answer, plus suggesting they check their OpenCode dashboard/subscription page.

I could do a quick web search to be helpful. Let me try one search quickly.

</details>

**Tool call `websearch`** — status: `completed`

Input:

```json
{
  "query": "opencode big pickle model usage limits"
}
```

Output:

<details><summary>Show tool output</summary>

````text
## [Console models](https://opencode.ai/docs/console/models/)

OpenCode Console provides a list of models tested and verified by the OpenCode team. Sign in and add credits to use them with OpenCode, or create an API key for another coding agent.

Console works like any other provider in OpenCode. It’s completely optional, and you can use any other provider instead. For a subscription with included usage, see OpenCode Go.

...

## Endpoints

You can also access the models directly through the following API endpoints. Free-tier chat models require OpenCode; use paid models or Go from other clients.

Each model is listed with its native API, but every text model also works through the other APIs, which Console translates. See Base URLs for the full set.

| Model | Model ID | Endpoint | AI SDK Package |
| --- | --- | --- | --- |

...

| Big Pickle | big-pickle | `https://opencode.ai/inference/openai/v1/chat/completions` | `@ai-sdk/openai-compatible` |

...

## Pricing

Console uses pay-as-you-go pricing. Below are the prices per 1M tokens, with image models priced per image and video models priced per second where noted.

| Model | Input | Output | Cached Read | Cached Write |
| --- | --- | --- | --- | --- |
| Big Pickle | Free | Free | Free | - |

...

### Free models

...

- Big Pickle is a stealth model that’s free on OpenCode for a limited time. The team is using this time to collect feedback and improve the model.

...

- Big Pickle: During its free period, collected data may be used to improve the model.

## [Free-tier BigPickle quota is exhausted almost instantly (1–5 min / ~5 messages), forcing a 24-hour cooldown](https://github.com/anomalyco/opencode/issues/60990)

# Free-tier BigPickle quota is exhausted almost instantly (1–5 min / ~5 messages), forcing a 24-hour cooldown

- State: closed
- Author: WinterGate-IC
- Created: 2026-11-01T01:07:12Z
- Updated: 2026-11-04T00:52:21Z
- Repository: anomalyco/opencode
- Number: #60990

## Labels

- pending close
- triaging

## [Free models blocked in v2.1.4 (FreeUsageLimitError) while v1.19.4 works with the same account/key/IP](https://github.com/anomalyco/opencode/issues/59027)

# Free models blocked in v2.1.4 (FreeUsageLimitError) while v1.19.4 works with the same account/key/IP

- State: closed
- Author: a-d-gordienko
- Created: 2026-10-25T17:22:56Z
- Updated: 2026-10-26T17:24:27Z
- Repository: anomalyco/opencode
- Number: #59027

## Labels

- pending close
- triaging

## [Big Pickle usage limits : r/opencodeCLI](https://www.reddit.com/r/opencodeCLI/comments/1qsijka/big_pickle_usage_limits/)
Published: 2026-01-31T23:59:05.000Z

# Big Pickle usage limits

Posted by **u/Agent_E11** in r/opencodeCLI · 0 points · 5 comments · January 31, 2026 at 11:59 PM UTC

Current usage

The above image is in the top right corner of a conversation I have with Big Pickle.

I assume this is the "tokens used", "usage percent", "dollars charged", and version of OpenCode.

I have a few questions:

* Where can I find the exact usage limits for Big Pickle?
* I have tried `opencode stats`, but that seems to just print total stats, and nothing about usage limits.
* A few days ago it was at 17%. Does it reset every day?

## Top comments (3 shown of 5 reported)

**u/MagicalTheory** · 4 points · February 1, 2026 at 12:11 AM UTC
> Its your context window for your current session. Dividing 11k by 6% gets you around 200k, which is glm 4.6's context window limit(what we think Big Pickle is based on)

**u/noctrex** · 1 point · February 1, 2026 at 12:33 AM UTC
> There are no public usage limits, But I guess if you overuse it, it will inform

## [Big Pickle (stealth) on OpenCode Zen: Free Limits](https://horizonlux.com/tools/ai-models/free/opencode-zen-big-pickle)

# Big Pickle (stealth) on OpenCode Zen

OpenCode Zen Free app

The catch: Free only inside OpenCode and only for a limited time. Several free models collect your data to improve the model (Big Pickle, Tidepool Alpha, Iceman, Flint 40B), and the NVIDIA models are trial use only. DeepSeek V4.1 Flash and Hy4 flash are zero-retention and not trained on; Beam is not trained on but keeps data for 30 days.

| Access | Free app |
| --- | --- |
| Free limits | Priced Free (input, output, cached read) on the Zen pricing table for a limited time. Runs inside OpenCode (model "opencode/big-pickle"); the per-IP daily cap on free requests is not published. |
| Modality | text, code |
| Credit card | Not required |
| Commercial use | – |
| Trains on your data | Yes, on the free tier |
| Licence or terms | OpenCode Terms of Use (effective 15 Aug 2026) |
| Context window | 200,000 tokens |
| Model id | `big-pickle` Copy model id |
| Base URL | – |
| Last checked | 25 Nov 2026 |

## How to use Big Pickle (stealth)

Use it in the app or the browser with a free account. There is no free API behind it.

...

- Free tiers are shared capacity: treat the limits as a ceiling, not a promise, and keep a paid fallback.

...

Source: opencode.ai/docs/zen, checked 25 Nov 2026.

## [Big Pickle AI: Free OpenCode Zen Model, Limits + the Catch](https://www.ayautomate.com/free-models/opencode-zen-big-pickle)

# Big Pickle by OpenCode Zen

Free coding model via OpenCode Zen (tier S+, SWE-bench ~72%).

Access Free API tier

Free limits Free for a limited time · limits not published

Modality code, text

Credit card Not required

Commercial use Unclear, verify

Context window 200,000 tokens

Model ID big-pickle

Checked Nov 12, 2026

...

### What are Big Pickle's usage limits?

OpenCode's Zen docs list Big Pickle as free for a limited time, with input, output and cached reads all at $0, and publish no usage cap or rate limit for it (checked October 2026). The free period can end or tighten without notice, so keep a paid fallback model configured.

### What does "free usage exceeded" mean on Big Pickle?

The Zen docs don't document that message. It means your free usage is used up for the moment: wait and retry later, or switch to a paid model on OpenCode Zen so your session keeps running.

## [Big Pickle is free on OpenCode Zen | freetokens](https://freetokens.fyi/models/big-pickle)

## Where it's free now 1 channel tracked

OpenCode Zen live

no end announced

free since Oct 17, 2025

works · Oct 6 per-IP limit

Checked Nov 12 · catalogue

...

## Channel details

### OpenCode Zen live✓ humans✓ agents

 Tested by us
: works · Oct 6 per-IP limit

checked Oct 6 · 2 checks · from 2 networks
Model ID
: `opencode/big-pickle` Copy model ID opencode/big-pickle
To start
: $0 · no account Free models run inside the OpenCode app with no account; the Zen API key route needs billing details
Use it
: CLI only
Free condition
: Inside the OpenCode app, no account; the raw API refuses free models (403 FreeTierError)
Limit (stated)
: not published
Started
: Oct 17, 2025
End
: no end announced free since Oct 17, 2025
Data policy
: may train
Channel type
: agent tool
Checked
: Nov 12 · catalogue

Generated by build.py from data/*.json. Measured limits are one-off light readings from our own account, not load tests. Data as of Dec 9. Data: CC BY 4.0

## [OpenCode "Free Usage Limit Reached" or "No Longer Supports Free Models": Fixes (2026)](https://teamorouter.com/blogs/opencode-free-usage-limit)
Published: 2026-10-26T00:00:00.000Z

2026-10-26 · Updated 2026-11-02

## Short answer

OpenCode's free models, such as Big Pickle and DeepSeek V4.1 Flash Free, run on OpenCode's hosted gateway (called Zen in OpenCode 1 and Console in the OpenCode 2 docs). When the gateway refuses a request, the app shows one of the errors below. OpenCode's support bot says restarting the app or switching to another free model won't clear it.

Check your OpenCode version first. On October 26, 2026 an OpenCode maintainer pinned #59387 as the main issue for free-tier problems: most reports come from OpenCode v1 (versions `0.x` and `1.x`, such as Desktop 1.19.4), which no longer supports free models, and updating to OpenCode v2 (2.1.4 at the time) fixed it for many people. The v1 desktop app's built-in updater keeps you on `1.x`, so download v2 yourself from opencode.ai/v2/docs. Steps are below.

If you're already on the latest v2, you have three ways to keep going:

- Wait, or ask OpenCode support. If the countdown never clears or you think the block is wrong, email help@anoma.ly.
- Pay OpenCode. Subscribe to OpenCode Go, or add Console credits and use paid models.
- Connect your own provider. OpenCode works with any OpenAI-compatible API. Requests to it don't go through OpenCode's free tier, so its limits and IP block don't apply. TeamoRouter is one option; setup is below.

## What the messages look like

```text
Free usage exceeded, subscribe to Go
retrying in 50427s - attempt #1

Free usage limit reached. Subscribe to OpenCode Go to keep going: https://opencode.ai/go

Free usage limit reached. Connect a provider or subscribe to OpenCode Go to keep going, or switch models.

Error from provider (Console): OpenCode's free tier can only be used from within OpenCode

OpenCode's free models aren't available from your current network because we've detected abusive traffic from this IP address. This isn't related to your account. If you're on a VPN or proxy, turn it off and try again, or subscribe to OpenCode Go at https://opencode.ai/go to keep building.

...

You've used today's free messages. They reset at …
This version of OpenCode Desktop no longer supports free models
OpenCode 1.18.0 or newer is required to use the free tier

...

The first comes from OpenCode 1.19.x, including the desktop app (#58781, #58941). The second is logged as `FreeUsageLimitError` (#58205). The third is the same error as worded in OpenCode 2's current source code. The last three are listed in OpenCode's pinned free-tier issue (#59387).

## "Free usage exceeded" and "Free usage limit reached"

What it means. You've used the free allowance. OpenCode's support bot says the allowance and the retry countdown are set by the OpenCode service for your account, not by the app (#58941), and that the limit can also apply per workspace and network (#58205). OpenCode doesn't publish the size of the free allowance or its reset schedule.

What to do:

1. Check the reset time in the OpenCode Console, where the bot says it's shown.
2. If you're on a VPN, proxy or shared network, try without it.
3. Update to OpenCode v2. Check your version with `opencode --version` in a terminal, or Settings → About in the desktop app. On v1 (`0.x` or `1.x`), install v2 instead of using the built-in updater, which stays on `1.x`: 

- Desktop: download it from opencode.ai/v2/docs, or on macOS run `brew install --cask opencode-desktop`.
- Terminal: `curl -fsSL https://opencode.ai/v2/install | bash` on macOS and Linux, or `npm install -g @opencode/cli`. Remove the v1 package first if you installed it with a package manager (for example `npm uninstall -g opencode-ai`). Chocolatey and Scoop don't support v2, so on Windows use the desktop app, npm or a standalone binary. The maintainers say updating to v2 has fixed the error for many people (#59387).
4. Subscribed to Go and still see free limits? Run `/connect`, choose OpenCode Go, paste your Go API key, then pick a Go model (`opencode-go/...`) in `/models` rather than a free model (`opencode/...-free`).
5. If it still happens on the latest v2, comment in #59387 with your OpenCode version, operating system, model, exact error and reset time. For account or billing problems, email help@anoma.ly. Don't post account details in public issues.

Not confirmed: many reports from October 19–26, 2026 describe the error on the first request of the day, with zero usage in the Console, or with a countdown that keeps restarting (#58284, #58814, #59140). On October 26 OpenCode's maintainers started closing these as duplicates of #59387, which says most come from OpenCode v1.

## "OpenCode's free tier can only be used from within OpenCode"

What it means. The free models only accept requests from OpenCode itself. OpenCode's Console docs say other clients need paid models or Go.

...

## "Free models aren't available from your current network"

What it means. OpenCode's abuse detection has flagged the IP address you connect from, not your account. OpenCode's support bot adds that shared or carrier networks can be flagged because of other people's traffic, and that reinstalling or signing in again won't help (#56916, #57074).

What to do: turn off your VPN or proxy and try again. If you aren't using one, email help@anoma.ly and ask for the IP to be reviewed. Only the OpenCode team can lift the flag.
````
</details>


### [42] ASSISTANT · 10:14:02
<details><summary>Reasoning</summary>

Answer concisely. Key facts: Big Pickle is a free stealth model, free for a limited time, no published hard cap but there is a per-IP/per-account daily free-message cap that isn't documented, with 24h cooldown reports. 200k context window. Data may be used for training.

</details>

Short version: yes, there are limits — but OpenCode doesn't publish the exact numbers.

**What's known:**

- **Cost:** Big Pickle is $0 on OpenCode's hosted tier (Console/Zen) — free for a limited time while they collect feedback on this stealth model.
- **Hidden quota:** There's a per-account/per-IP daily cap on free messages. It's undocumented, and people report hitting "Free usage limit reached — subscribe to OpenCode Go" with a 24-hour cooldown, sometimes within 5–10 messages if they're sharing an IP or on a flagged VPN.
- **IP flagging:** Free models only work from inside OpenCode, and abusive/shared-network traffic can get an IP blocked entirely — that's separate from your account.
- **Context window:** 200k tokens (that percentage counter you may see in the UI is *context used in the session*, not your daily quota).
- **Trade-off:** On the free tier, your conversations may be used to train/improve the model.

**If you hit a cap:** wait out the reset, turn off any VPN/proxy, or move to OpenCode Go / your own provider key to bypass the free tier entirely.

So practically: fine for normal use, but treat it as shared, revocable capacity — not a guaranteed daily allowance. If you're planning long agent runs, it's worth having a paid fallback configured.


### [50] IDLE · 10:14:07

### [54] USER · 10:15:06

if i am working in a company whihc has its own ai integration, can i use that?


### [55] ASSISTANT · 10:15:06
<details><summary>Reasoning</summary>

The user asks: if working at a company with its own AI integration, can they use that (with OpenCode presumably)? This is an OpenCode question — configuring a custom provider (OpenAI-compatible endpoint, base URL, API key) via opencode config. I know the general shape: `opencode.json` with `provider` config, npm `@ai-sdk/openai-compatible`, options baseURL/apiKey. Could verify via docs, but I'm fairly confident. Better to be accurate — maybe quickly fetch the docs page on providers. Let me do a quick webfetch of opencode.ai/docs/providers or the local docs. Actually, could check if opencode is installed locally and read config docs. Simpler: fetch https://opencode.ai/docs/providers/.

Let me answer with a config example. I'll do one fetch to be safe.

</details>

**Tool call `webfetch`** — status: `completed`

Input:

```json
{
  "url": "https://opencode.ai/docs/providers/",
  "format": "markdown"
}
```

Output:

<details><summary>Show tool output</summary>

````text
# Providers

OpenCode includes a provider and model catalog from [models.dev](https://models.dev). For most providers, connect an
account first, then select a model.

## Setup

Run `/connect`, choose a provider, and enter its credentials. Then run `/models` to select one of its models.

```text
/connect
/models
```

## Go

[OpenCode Go](/console/go) is an optional subscription for coding models tested by the OpenCode team. Subscribe in the
[console](https://opencode.ai/console), then connect your **OpenCode** account.

```text
/connect
# Select OpenCode, then sign in with your OpenCode account.
/models
```

See the [Go guide](/console/go) for usage limits, endpoints, and privacy details.

## ChatGPT

Use a ChatGPT Plus or Pro plan instead of an OpenAI API key. Connect **OpenAI**, then choose **Sign in with ChatGPT**
or one of the legacy **Codex** sign-in methods. Usage counts against your plan, so these models show no cost.

```text
/connect
/models
```

### Context limits

By default, OpenCode caps the context window for these sign-ins below each model's real limit. The caps match the
defaults in Codex, so your plan usage is consumed at a similar rate as it would be in other OpenAI products.

| Model                 | Input limit |
| --------------------- | ----------- |
| GPT-6.1 Sol and newer | 500,000     |
| Older models          | 272,000     |

To opt out, disable the cap plugin in your config. The `-` prefix turns off a built-in plugin; all other plugins stay
enabled.

```jsonc title="opencode.jsonc"
{
  "plugins": ["-opencode.provider.openai-context-caps"],
}
```

## Claude Agent

Use your Claude plan or another Claude Code login. Claude Agent runs Claude Code on your machine, so install Claude Code
2.1.248 or later and sign in first.

```bash
claude auth login
```

Then connect **Claude Agent** and choose a model. The model list comes from Claude Code. Effort levels are variants, such
as `claude-agent/opus#high`.

```text
/connect
# Select Claude Agent.
/models
```

See [Claude Agent](/claude-agent) for details.

## Google

OpenCode supports Gemini models from Google with a Google AI Ultra plan or a Gemini API key. Run `/connect`, pick
Google AI Ultra plan and choose Sign in with Google (AI Ultra), or pick Gemini API key and paste a key from
[Google AI Studio](https://aistudio.google.com/apikey).

Signing in with your Google AI Ultra plan is a pilot. It includes a monthly allowance shared across all Gemini models,
separate from your limits in other Google apps. These requests follow Google's
[Unpaid Services Terms](https://ai.google.dev/gemini-api/terms#unpaid-services): Google logs prompts, code, tool calls
and responses to improve its models, including through human review. Use a Gemini API key if you need Google's paid
data terms. [Learn more](https://ai.dev/connect) about using your plan in other apps.

## Custom

Add a provider when its API is not already in the catalog. This OpenAI-compatible example defines the credential,
runtime package, endpoint, and first model together.

```jsonc title="opencode.jsonc"
{
  "$schema": "https://opencode.ai/config.json",
  "providers": {
    "acme": {
      "name": "Acme",
      "env": ["ACME_API_KEY"],
      "package": "@opencode/ai/providers/openai-compatible",
      "settings": {
        "baseURL": "https://llm.acme.example/v1",
      },
      "models": {
        "qwen3-coder": {
          "name": "Qwen 3 Coder",
        },
      },
    },
  },
}
```

The `providers` object is keyed by the provider ID used in model references, such as `acme/qwen3-coder`.

| Field | Purpose |
| --- | --- |
| `name` | Display name. |
| `env` | Ordered environment variable names that can provide the credential. |
| `package` | Runtime provider package. |
| `canonical` | Built-in provider ID whose catalog defaults this provider inherits. |
| `compatibility` | API quirks shared by every model of this provider. See [Compatibility](/models#compatibility). |
| `settings` | Typed OpenCode controls and JSON options passed to the runtime package. |
| `headers` | String-valued HTTP headers added to requests. |
| `body` | JSON fields merged into request bodies. |
| `models` | Models to add or override, keyed by the OpenCode model ID. |

## Endpoint

Override `settings.baseURL` to send a catalog provider through a proxy or compatible endpoint. Its existing package,
models, and connection still apply.

```jsonc title="opencode.jsonc"
{
  "$schema": "https://opencode.ai/config.json",
  "providers": {
    "anthropic": {
      "settings": {
        "baseURL": "https://llm-proxy.example.com/anthropic",
      },
    },
  },
}
```

`settings` is package-specific. A field only has an effect when the selected package supports it.

## Requests

Use `headers` for additional HTTP headers and `body` for JSON fields that should be merged into every request body.

```jsonc title="opencode.jsonc"
{
  "$schema": "https://opencode.ai/config.json",
  "providers": {
    "openai": {
      "headers": {
        "X-Gateway-Tenant": "engineering",
      },
      "body": {
        "metadata": {
          "application": "opencode",
        },
      },
    },
  },
}
```

Both fields can also be set on a model or variant when only part of a provider's traffic needs the override.

```jsonc title="opencode.jsonc"
{
  "$schema": "https://opencode.ai/config.json",
  "providers": {
    "openai": {
      "models": {
        "gpt-6.1-sol": {
          "headers": { "X-Model-Tier": "coding" },
          "variants": [
            {
              "id": "batch",
              "body": { "service_tier": "flex" },
            },
          ],
        },
      },
    },
  },
}
```

## Timeouts

HTTP requests wait up to five minutes for response headers (ten minutes for Gemini and DeepSeek models) and up to
fifteen minutes between streamed response chunks.
Set the provider's `settings.headerTimeout` or `settings.chunkTimeout` to a number of milliseconds to change a limit,
or to `false` to disable it. `settings.timeout` additionally bounds the whole request from send until the response
completes; it has no default. These configuration settings apply provider-wide, not per model or variant. On a
WebSocket transport, `chunkTimeout` bounds the gap between frames instead and defaults to thirty minutes.

```jsonc title="opencode.jsonc"
{
  "$schema": "https://opencode.ai/config.json",
  "providers": {
    "anthropic": {
      "settings": {
        "headerTimeout": 600000,
        "chunkTimeout": false,
      },
    },
  },
}
```

A request that exceeds either limit fails with a transport error. OpenCode retries a timed-out request up to three
times before giving up.

## Request encoding

`settings.encoding` compresses HTTP request bodies with `"zstd"` or `"gzip"`, or sends plain JSON with `"none"`. Set it
on a provider, model, or variant; the most specific value wins. Only enable an encoding the endpoint decodes: most
providers and gateways reject compressed bodies. OpenAI defaults to `"zstd"` when signed in with ChatGPT and no custom
`baseURL` is configured; API keys send plain JSON. WebSocket messages are unaffected.

```jsonc title="opencode.jsonc"
{
  "$schema": "https://opencode.ai/config.json",
  "providers": {
    "openai": {
      "settings": { "encoding": "none" },
    },
  },
}
```

## Packages

The `package` field selects the runtime that communicates with a provider. Use the compatible runtime for APIs that
implement the OpenAI request format.

```jsonc title="opencode.jsonc"
{
  "$schema": "https://opencode.ai/config.json",
  "providers": {
    "acme": {
      "package": "@opencode/ai/providers/openai-compatible",
      "settings": {
        "baseURL": "https://llm.acme.example/v1",
      },
      "models": {
        "qwen3-coder": {},
      },
    },
  },
}
```

Native package options include:

- `@opencode/ai/providers/openai`
- `@opencode/ai/providers/openai/chat`
- `@opencode/ai/providers/openai/responses`
- `@opencode/ai/providers/openai-compatible`
- `@opencode/ai/providers/openai-compatible/responses`
- `@opencode/ai/providers/anthropic`
- `@opencode/ai/providers/anthropic-compatible`
- `@opencode/ai/providers/google`
- `@opencode/ai/providers/google-vertex`
- `@opencode/ai/providers/google-vertex/gemini`
- `@opencode/ai/providers/google-vertex/chat`
- `@opencode/ai/providers/google-vertex/responses`
- `@opencode/ai/providers/google-vertex/messages`
- `@opencode/ai/providers/azure`
- `@opencode/ai/providers/azure/chat`
- `@opencode/ai/providers/azure/responses`
- `@opencode/ai/providers/amazon-bedrock`
- `@opencode/ai/providers/amazon-bedrock/mantle`
- `@opencode/ai/providers/amazon-bedrock/mantle/chat`
- `@opencode/ai/providers/amazon-bedrock/mantle/messages`
- `@opencode/ai/providers/amazon-bedrock/mantle/responses`
- `@opencode/ai/providers/openrouter`
- `@opencode/ai/providers/xai`

You can also use an npm package such as `@acme/opencode-provider` or an absolute `file://` URL for a local package.

```jsonc title="opencode.jsonc"
{
  "$schema": "https://opencode.ai/config.json",
  "providers": {
    "acme": {
      "package": "@acme/opencode-provider",
      "models": { "acme-coder": {} },
    },
  },
}
```

## Models

Add or override models in a provider's `models` map. The map key is the model ID used by OpenCode; `modelID` changes the
ID sent to the provider.

```jsonc title="opencode.jsonc"
{
  "$schema": "https://opencode.ai/config.json",
  "model": "openai/coding",
  "providers": {
    "openai": {
      "models": {
        "coding": {
          "modelID": "gpt-6.1-sol",
          "name": "GPT-6.1 Sol Coding",
        },
      },
    },
  },
}
```

| Field | Purpose |
| --- | --- |
| `modelID` | Model or deployment ID sent to the provider. |
| `name` | Display name. |
| `family` | Model family used for grouping related models. |
| `type` | What the model produces: `chat`, `decision`, `image`, `video`, `realtime`, `embedding` or `transcription`. Defaults to `chat`; only chat models are offered for sessions. Realtime models that answer in speech are offered for voice, and set to `disabled: true` they aren't. |
| `releaseDate` | Release date as `YYYY-MM-DD` or `YYYY-MM`. |
| `package` | Runtime override for this model. A transcription model names its transcription protocol, such as `@opencode/ai/protocols/openai-transcription`; a realtime model takes none, since voice sessions start through its API. |
| `settings` | Model-level OpenCode controls and package-specific JSON settings. |
| `headers` | Additional string-valued request headers. |
| `body` | Additional JSON request body fields. |
| `capabilities` | Tool support, accepted input and output media types, temperature support, and reasoning controls. |
| `compatibility` | API quirks for this model, overriding the provider's. See [Compatibility](/models#compatibility). |
| `variants` | Named variants with their own `settings`, `headers`, and `body`. |
| `cost` | Input, output, and optional cache pricing per million tokens. |
| `limit` | Context, input, and output token limits. |
| `disabled` | Removes the model from selection when `true`. |

See [Models](/models) for selection, defaults, capabilities, limits, costs, and variants.

## Azure

Azure's standard catalog endpoint needs a resource name in addition to its credential. Set `settings.resourceName`
once, then connect an API key or use the Microsoft Entra ID session from the Azure CLI as described in
[Provider accounts](/cli/providers).

```jsonc title="opencode.jsonc"
{
  "$schema": "https://opencode.ai/config.json",
  "providers": {
    "azure": {
      "settings": {
        "resourceName": "my-models",
      },
    },
  },
}
```

Find the **Resource name** in the [Azure portal](https://portal.azure.com/) or
[Microsoft Foundry](https://ai.azure.com/). It is also the first part of endpoints such as
`https://my-models.openai.azure.com/` and `https://my-models.services.ai.azure.com/`.

```bash
az cognitiveservices account list \
  --query "[].{name:name,resourceGroup:resourceGroup}" \
  --output table
```

To use Entra ID, install the [Azure CLI](https://learn.microsoft.com/en-us/cli/azure/install-azure-cli), sign in, then
choose **Microsoft Entra ID (Azure CLI)** when connecting Azure.

```bash
az login
```

Enter the resource name when connecting if it is not already supplied by configuration or the environment. A resource
name saved with a connection takes precedence over configuration; connect again to change it.

Azure CLI connections use the account selected in the Azure CLI. For a resource in another tenant or subscription,
select both explicitly.

```bash
az login --tenant TENANT_ID
az account set --subscription NAME_OR_ID
```

Instead of configuration, `AZURE_RESOURCE_NAME` supplies the resource name to the OpenCode server. The legacy
`AZURE_COGNITIVE_SERVICES_RESOURCE_NAME` variable also works.

### Deployments

Azure serves a model only through a deployment, so OpenCode lists the deployments of your resource and shows those
instead of the whole Azure catalog. The list loads in the background after startup, after connecting, and after
switching accounts. To pick up a deployment added later, restart OpenCode or connect again.

- Until the list loads for a connection, or if it fails, the whole catalog stays available.
- A failed reload for the same connection keeps its last complete inventory.
- Switching accounts never shows the previous account's inventory; the new account starts from the whole catalog.
- Deployments inherit limits, costs, and capabilities from their catalog models.

Deployment names are their model IDs, in lowercase because Azure ignores case in names, for example
`azure/gpt-production`. A deployment named after its model, such as `gpt-6-luna`, keeps the catalog ID. These IDs stay
stable when other deployments are added or removed.

OpenCode matches a deployment to the catalog by the model it deploys, or by its name when Azure spells the model
differently, as with `gpt-4` for GPT-4 Turbo. A deployment named after another model, such as `gpt-6.1-sol` deploying
`gpt-6-luna`, shows that model's name, limits, and costs.

With the Azure CLI, OpenCode lists deployments through the Azure management API, which needs read access to the
resource. If that fails, and always with an API key, it uses the resource's legacy deployment inventory. Discovery reads
every page before publishing the list. A custom `settings.baseURL` keeps the catalog.

Configure a deployment explicitly when its model is not in the catalog, such as a fine-tuned model, or to map a model ID
to a deployment yourself. OpenCode logs a warning naming such deployments. Explicitly configured models are always
kept.

```jsonc title="opencode.jsonc"
{
  "$schema": "https://opencode.ai/config.json",
  "providers": {
    "azure": {
      "models": {
        "gpt-6-luna": {
          "modelID": "gpt-production",
        },
      },
    },
  },
}
```

Your identity needs one of these roles:

- **Cognitive Services OpenAI User** for Azure OpenAI models.
- **Cognitive Services User** for other Foundry models.

If a request uses a token from the wrong tenant, sign in again with the required tenant.

```bash
az login --tenant TENANT_ID
```

## Bedrock

Amazon Bedrock uses the AWS default credential chain. A named AWS profile is the simplest durable setup; OpenCode also
recognizes access-key environments, web identity, and container credentials.

```bash
aws configure sso --profile work
aws sso login --profile work
```

Select the profile and region in provider settings. A configured `profile`, `AWS_PROFILE`, `AWS_ACCESS_KEY_ID`, web
identity token file, or container credential URI activates the provider; a region alone does not.

```jsonc title="opencode.jsonc"
{
  "$schema": "https://opencode.ai/config.json",
  "providers": {
    "amazon-bedrock": {
      "settings": {
        "profile": "work",
        "region": "us-west-2",
      },
    },
  },
}
```

Without an explicit region, OpenCode uses `AWS_REGION`, then `AWS_DEFAULT_REGION`, then `us-east-1`. For a private or
VPC endpoint, set `baseURL` while keeping the same profile and region.

```jsonc title="opencode.jsonc"
{
  "$schema": "https://opencode.ai/config.json",
  "providers": {
    "amazon-bedrock": {
      "settings": {
        "profile": "work",
        "region": "us-west-2",
        "baseURL": "https://bedrock-runtime.vpce.example.com",
      },
    },
  },
}
```

Bedrock API keys use `AWS_BEARER_TOKEN_BEDROCK`. Other AWS variables feed SigV4 and are not stored as OpenCode API-key
accounts.

## Vertex

Google Vertex uses Application Default Credentials (ADC) and needs a project before its models become available.
Create local ADC, then set the project and location in provider settings.

```bash
gcloud auth application-default login
```

```jsonc title="opencode.jsonc"
{
  "$schema": "https://opencode.ai/config.json",
  "providers": {
    "google-vertex": {
      "settings": {
        "project": "my-project",
        "location": "us-central1",
      },
    },
  },
}
```

OpenCode also resolves the project from `GOOGLE_VERTEX_PROJECT`, `GOOGLE_CLOUD_PROJECT`, `GCP_PROJECT`, or
`GCLOUD_PROJECT`, in that order. It resolves the location from `GOOGLE_VERTEX_LOCATION`, `GOOGLE_CLOUD_LOCATION`, or
`VERTEX_LOCATION`, and defaults to `us-central1`.

```bash
GOOGLE_CLOUD_PROJECT=my-project GOOGLE_VERTEX_LOCATION=europe-west4 opencode --standalone
```

Service accounts work through the same ADC path. Point `GOOGLE_APPLICATION_CREDENTIALS` at the service-account JSON
file and still provide a project through settings or one of the project variables above.

```bash
GOOGLE_APPLICATION_CREDENTIALS=/secure/vertex.json \
GOOGLE_CLOUD_PROJECT=my-project \
opencode --standalone
```

Use the single `google-vertex` provider ID for Gemini, Anthropic, and OpenAI-compatible Vertex catalog models. The old
`google-vertex-anthropic` provider ID is unavailable in V2.

## Copilot

GitHub Copilot supports device OAuth rather than manual API-key entry. Connect **GitHub Copilot**, choose GitHub.com or
GitHub Enterprise, finish the device flow, then open `/models`.

```text
/connect
# Select GitHub Copilot, then Login with GitHub Copilot.
/models
```

For GitHub Enterprise, enter the deployment URL or domain when prompted. OpenCode uses a Copilot API endpoint returned
by GitHub when available; otherwise it derives the endpoint from the enterprise domain.

```text
company.ghe.com
```

The connected account needs Copilot Chat access. If GitHub reports no entitlement, sign up for Copilot Free or ask the
organization to assign a Copilot seat, then connect again. OpenCode fetches the account's current model list after login
and whenever the active Copilot account changes.

## Ollama

Start Ollama and pull a model. OpenCode probes `http://127.0.0.1:11434`, discovers completion models, and adds them to
`/models` without an account connection.

```bash
ollama serve
ollama pull qwen3:8b
```

Point OpenCode at a remote or proxied Ollama server with `settings.baseURL`. Include `/v1`; OpenCode derives the native
`/api/tags` and `/api/show` discovery paths from it. `apiKey` is optional and is sent as a bearer token to discovery and
model requests.

```jsonc title="opencode.jsonc"
{
  "$schema": "https://opencode.ai/config.json",
  "providers": {
    "ollama": {
      "settings": {
        "baseURL": "https://ollama.example.com/v1",
        "apiKey": "{env:OLLAMA_API_KEY}",
      },
    },
  },
}
```

Discovery refreshes periodically and keeps the last successful inventory during a temporary outage. Embedding-only
models do not appear because OpenCode only adds models whose Ollama metadata includes the `completion` capability.

## Runtimes

LM Studio and vLLM also have built-in local discovery. Their default endpoints are
`http://127.0.0.1:1234/v1` and `http://127.0.0.1:8000/v1`.

```jsonc title="opencode.jsonc"
{
  "$schema": "https://opencode.ai/config.json",
  "providers": {
    "lmstudio": {
      "settings": { "baseURL": "http://gpu-host:1234/v1" },
    },
    "vllm": {
      "settings": { "baseURL": "http://gpu-host:8000/v1" },
    },
  },
}
```

LM Studio discovers language models from `/api/v1/models`. vLLM checks `/health` before reading `/v1/models`; its
discovery cannot infer tool support, so discovered vLLM models start with tools disabled. For another OpenAI-compatible
runtime, use the [custom provider](#custom) recipe and list its models explicitly.

## Gateways

OpenRouter uses its native runtime and catalog. Provide `OPENROUTER_API_KEY` to the OpenCode server or connect an
OpenRouter account, then refer to models with the full OpenRouter model ID after the provider prefix.

```jsonc title="opencode.jsonc"
{
  "$schema": "https://opencode.ai/config.json",
  "model": "openrouter/anthropic/claude-sonnet-5.5",
}
```

Keep the native OpenRouter package when overriding its endpoint or routing through an OpenRouter-compatible gateway.
This preserves OpenRouter request and reasoning behavior.

```jsonc title="opencode.jsonc"
{
  "$schema": "https://opencode.ai/config.json",
  "providers": {
    "openrouter": {
      "settings": {
        "baseURL": "https://openrouter-gateway.example.com/api/v1",
      },
      "headers": {
        "X-Gateway-Tenant": "engineering",
      },
    },
  },
}
```

For a gateway that exposes an OpenAI-compatible API but has its own model inventory, define a custom provider instead.
The configuration key becomes the provider prefix and each `models` key becomes a selectable model ID.

```jsonc title="opencode.jsonc"
{
  "$schema": "https://opencode.ai/config.json",
  "model": "company/coder",
  "providers": {
    "company": {
      "env": ["COMPANY_GATEWAY_KEY"],
      "package": "@opencode/ai/providers/openai-compatible",
      "settings": {
        "baseURL": "https://gateway.example.com/v1",
      },
      "models": {
        "coder": { "modelID": "upstream/coder-v2" },
      },
    },
  },
}
```

## LiteLLM

<Callout type="warning">
  LiteLLM support is experimental and may change in any release. It's on in development builds; in releases, turn it on
  with `"experimental": { "litellm": true }` or `OPENCODE_FLAGS=litellm`.
</Callout>

For a team, put the proxy's URL in the [system config](/config#locations) on every machine. Add
[policies](/policies#providers) if LiteLLM should be the only provider:

```jsonc title="/Library/Application Support/opencode/opencode.json"
{
  "$schema": "https://opencode.ai/config.json",
  "experimental": { "litellm": true },
  "providers": {
    "litellm": { "settings": { "baseURL": "https://ai.company.example" } },
  },
  "policies": [
    { "action": "provider.use", "resource": "*", "effect": "deny" },
    { "action": "provider.use", "resource": "litellm", "effect": "allow" },
  ],
}
```

Each developer then runs `/connect`, selects LiteLLM, and picks **Sign in with LiteLLM**. The browser opens the proxy's
sign-in page: your identity provider when LiteLLM has SSO set up, otherwise LiteLLM's username and password. After
signing in, they pick a team and approve. OpenCode lists the models that user and team can use, and renews the
sign-in by itself, so nobody pastes a key or signs in daily. Removing the connection signs it out on the proxy too.

Browser sign-in needs LiteLLM v1.99.0 or later. See LiteLLM's
[CLI sign-in](https://docs.litellm.ai/docs/proxy/cli_sso#browser-sign-in-with-pkce) docs for the proxy side, including
how long a sign-in's key lasts. LiteLLM's [SSO](https://docs.litellm.ai/docs/proxy/admin_ui_sso) is free for up to
5 users and needs a LiteLLM Enterprise license beyond that.

Without the system config, `/connect` asks for the proxy URL first. For a single machine, CI or an older proxy, pick
**LiteLLM API key** instead and enter a LiteLLM key; a virtual key lists only the models it can call. You can also
provide `LITELLM_API_KEY` (or `LITELLM_PROXY_API_KEY`) and `LITELLM_BASE_URL` (or `LITELLM_PROXY_URL`) to the
OpenCode server, or set them in config. The URL works with or without `/v1`. Discovery authenticates like chat
requests do: with the sign-in or a saved key, the provider's `env` variables or `settings.apiKey`, plus any `headers`
set on the provider.

```jsonc title="opencode.jsonc"
{
  "$schema": "https://opencode.ai/config.json",
  "experimental": { "litellm": true },
  "providers": {
    "litellm": {
      "settings": {
        "baseURL": "https://litellm.example.com",
        "apiKey": "{env:LITELLM_API_KEY}",
      },
    },
  },
}
```

OpenCode reads the proxy's `/v1/model/info` and adds its chat models with their context and output limits, tool calling,
image and PDF input, reasoning efforts, and prices. Embedding, image, audio and other non-chat models are left out. Tools
and images stay off for a model unless LiteLLM reports them. Claude models get Anthropic prompt-cache breakpoints. When a
model name has several deployments, OpenCode uses the smallest limits among them. A key that may not read model info
falls back to `/v1/models`, which gives limits but no capabilities. Without a cache price, cached tokens are priced as
input. The list refreshes every 10 minutes and when the key or config changes, and the last list stays during an outage.

Override a discovered model under `models`; your values win and the rest comes from LiteLLM. LiteLLM reports no type
for some image models, so disable one that shows up as a chat model:

```jsonc title="opencode.jsonc"
{
  "providers": {
    "litellm": {
      "models": {
        "qwen-coder": { "capabilities": { "tools": true }, "limit": { "context": 32768 } },
        "dall-e": { "disabled": true },
      },
    },
  },
}
```

## Errors

Provider and model errors usually identify the failed stage. Check the server process environment and the exact model
ID before changing packages.

| Error or symptom | Check |
| --- | --- |
| `No model is available for session ...` | No enabled model is currently selectable. Finish the provider-specific setup, then choose a model in `/models`. |
| `Model unavailable: provider/model` | The provider is inactive, the model ID is absent or disabled, or dynamic discovery no longer returns it. For custom aliases, check the `models` map key rather than `modelID`. |
| `Cannot initialize provider/model: NAME is required to resolve the provider endpoint` | A `${NAME}` placeholder remains in `baseURL`. Set that variable on the OpenCode server or replace the template with a complete endpoint. |
| `Azure resource name is missing` | Set `providers.azure.settings.resourceName`, `AZURE_RESOURCE_NAME`, or a complete `settings.baseURL`. |
| Vertex does not appear | Set a resolvable project in provider settings or a supported project variable. ADC alone does not activate the provider. |
| Bedrock does not appear | Provide a profile or another supported AWS credential-chain input. `AWS_REGION` by itself only selects a region. |
| Ollama has no models | Confirm the server exposes `/api/tags` and `/api/show` at the path derived from `baseURL`, and that `/api/show` reports the `completion` capability. |
| `Your Google account doesn't have an eligible Google AI Ultra plan` | Sign in with the Google Account that has the plan, or check it at [ai.dev/ultra](https://ai.dev/ultra). |
| Copilot has no models | Confirm the active OAuth account has Copilot Chat access. A failed model sync is logged as `failed to sync GitHub Copilot models`. |
| `Claude Code is not installed` | Install Claude Code, or set `OPENCODE_CLAUDE_PATH` to its path. |
| `Claude Code is not logged in` | Run `claude auth login`, then connect Claude Agent again. With `configDir`, run the command the error shows for that folder. |
| `Claude Code ... is too old` | Run `claude update`. |

V2 rejects the retired provider IDs with a direct replacement. Use `azure/<model>` instead of
`azure-cognitive-services/<model>`, and `google-vertex/<model>` instead of `google-vertex-anthropic/<model>`.

## WebSockets

OpenAI, xAI, and supported Azure Responses models can keep one WebSocket connection open per session. Consecutive steps
reuse the unchanged request prefix and only send content added since the previous response, reducing uploads in long
sessions.

```jsonc title="opencode.jsonc"
{
  "$schema": "https://opencode.ai/config.json",
  "providers": {
    "openai": {
      "settings": { "transport": "http" },
    },
  },
}
```

WebSocket behavior follows these rules:

- Built-in providers opt supported routes in according to their own policy.
- Provider `settings.transport: "websocket"` enables it; `"http"` disables it.
- `"websocket"` on a route without a WebSocket channel logs a warning and falls back to HTTP.
- OpenAI provider compaction uses the same connection.
- xAI continues from stored responses only. With its default `store: false`, each step is sent in full over the reused
  connection.
- A closed socket reconnects on the next step. If the connection cannot open, the session continues over HTTP.
- Provider plugins with `http.request` or `http.response` hooks stay on HTTP so each request remains observable.
````
</details>


### [65] ASSISTANT · 10:15:09
<details><summary>Reasoning</summary>

Answer: yes, if the company endpoint is OpenAI-compatible (or Anthropic-compatible, Azure, Vertex, Bedrock, LiteLLM, etc.), you can point OpenCode at it via a custom provider in opencode.json. Give the config snippet. Also mention caveats: company policy/ToS, whether they allow third-party clients, keys, proxies, and that requests go to their gateway so no OpenCode free-tier limits apply.

Keep it reasonably concise but useful. Also note: check with IT/security, don't paste keys in chat, use env var. And mention /connect for LiteLLM, and that many company gateways are LiteLLM or an OpenAI-compatible proxy.

Also context: the current session's working dir; config file location — global config at ~/.config/opencode/opencode.json (or %APPDATA%? On Windows, OpenCode config location). Docs mention "system config" /Library/Application Support/opencode/opencode.json for macOS. For Windows, likely %APPDATA%\opencode\opencode.json or ~/.config/opencode. I'll just say "your global opencode config (or project-level opencode.json)" without over-claiming exact path. Could mention `C:\Users\shank\.config\opencode\opencode.json`. Hmm, risky. I'll say global config location, and offer to set it up.

Let me check if there's an existing config quickly? That could be nice — glob for opencode.json in the user's config dir. Let's do a quick check to make the answer concrete.

</details>

**Tool call `shell`** — status: `completed`

Input:

```json
{
  "command": "$p = @(\"$env:USERPROFILE\\.config\\opencode\",\"$env:APPDATA\\opencode\",\"$env:LOCALAPPDATA\\opencode\"); foreach($d in $p){ if(Test-Path $d){ Get-ChildItem $d -Name } else { \"MISSING: $d\" } }"
}
```

Output:

<details><summary>Show tool output</summary>

```text
service.json
MISSING: C:\Users\shank\AppData\Roaming\opencode
MISSING: C:\Users\shank\AppData\Local\opencode

```
</details>


### [75] ASSISTANT · 10:15:17
<details><summary>Reasoning</summary>

No opencode.json yet; only service.json in ~/.config/opencode. So they'd create it.

Answer.

</details>

Yes — and it's the *better* path, because your company gateway isn't the free tier, so none of those daily caps or IP blocks apply.

**The rule:** OpenCode can talk to anything that speaks an OpenAI-compatible API. Most company setups are one of these:

- An **OpenAI-compatible gateway** (LiteLLM, Azure OpenAI, an internal proxy, OpenRouter-style router)
- **Azure / Vertex / Bedrock** — all have first-class support
- **LiteLLM specifically** — has dedicated SSO sign-in (`/connect` → LiteLLM → browser sign-in), which is the nicest option if that's what your company runs

**Custom gateway config** — you'd add this to `opencode.json` (you don't have one yet; you'd create it at `C:\Users\shank\.config\opencode\opencode.json`):

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "model": "company/coder",
  "providers": {
    "company": {
      "name": "Company AI",
      "env": ["COMPANY_GATEWAY_KEY"],
      "package": "@opencode/ai/providers/openai-compatible",
      "settings": { "baseURL": "https://llm.company.internal/v1" },
      "models": {
        "coder": { "modelID": "the-model-name-the-gateway-expects" }
      }
    }
  }
}
```

Set `COMPANY_GATEWAY_KEY` as an environment variable rather than pasting the key into the file. Then `/models` → pick `company/coder`.

**Three things to check before you wire it up:**

1. **Policy** — most corporate AI gateways are for sanctioned tools only (e.g. their approved IDE plugins). Using an unapproved client against them may violate the policy even though it's technically possible. Quick ask to IT/security is cheaper than the alternative.
2. **Auth type** — API key, SSO/browser flow, or Entra/AWS creds each need a different setup. If they use Azure OpenAI, `settings.resourceName` + Entra ID via `az login` works natively.
3. **Model quirks** — many internal gateways are only partially OpenAI-compatible (no tool calling, no streaming, or different limits). If tool calls break, the fix is usually setting `capabilities` on the model or adding `headers`/`body` overrides.

If you tell me which gateway your company runs (or paste the internal docs snippet), I can write the exact config for it.


### [83] IDLE · 10:15:24

### [87] USER · 10:21:28

where can i store my own custom agents.md files


### [88] ASSISTANT · 10:21:28
<details><summary>Reasoning</summary>

The user asks where to store custom "agents.md" files — i.e., AGENTS.md in OpenCode. Let me recall/verify. OpenCode docs on "Rules" cover AGENTS.md: project root, and global at ~/.config/opencode/AGENTS.md, plus support for CLAUDE.md fallback. There's also instructions config array. Let me fetch docs to be accurate.

Actually let me fetch https://opencode.ai/docs/rules/.

</details>

**Tool call `webfetch`** — status: `completed`

Input:

```json
{
  "format": "markdown",
  "url": "https://opencode.ai/docs/rules/"
}
```

Output:

<details><summary>Show tool output</summary>

````text
# Instructions

Add an `AGENTS.md` file to give OpenCode persistent project guidance. Use it for build commands, architecture notes, code conventions, and verification requirements.

```md title="AGENTS.md"
# Project instructions

- Run `bun typecheck` after changing TypeScript.
- Keep database queries in `src/database`.
- Do not edit generated files directly.
```

Commit project instruction files so everyone working in the repository receives the same guidance.

## Scope

Place `AGENTS.md` in the directory where its guidance should apply. OpenCode loads the global file followed by every `AGENTS.md` from the current workspace directory toward the home directory. For workspaces outside the home directory, it stops at the project root.

```text
~/.config/opencode/AGENTS.md
~/code/my-project/AGENTS.md
~/code/my-project/packages/AGENTS.md
~/code/my-project/packages/web/AGENTS.md  ← current workspace
```

In this example, all four files are loaded. They are combined in this order:

```text
~/.config/opencode/AGENTS.md
packages/web/AGENTS.md
packages/AGENTS.md
AGENTS.md
```

Keep guidance that applies everywhere in the global file. Put repository-wide guidance at the project root and more specific guidance closer to the code it covers. OpenCode combines the files and does not resolve conflicts between them.

If the workspace is outside the project root, only the global file is loaded. Set `OPENCODE_DISABLE_PROJECT_CONFIG=1` to skip project `AGENTS.md` discovery without disabling the global file.

### CLAUDE.md fallback

In any directory without an `AGENTS.md`, OpenCode reads `CLAUDE.md` instead. Without a global
`~/.config/opencode/AGENTS.md`, it reads `~/.claude/CLAUDE.md`. A directory's `AGENTS.md` always wins over its
`CLAUDE.md`, so a symlink between the two loads once.

Set `OPENCODE_DISABLE_CLAUDE_CODE_PROMPT=1` to skip every `CLAUDE.md`, or `OPENCODE_DISABLE_CLAUDE_CODE=1` to also skip
`.claude` skills. The server reads both when it starts. For the background service, persist them with
`opencode service set env` and run `opencode service restart`.

## Discovery

Instruction files below the workspace are discovered as the agent explores the project. Reading a file or listing a directory loads any `AGENTS.md` files between that target and the workspace.

```text
my-project/                         ← current workspace
├── AGENTS.md                       loaded initially
└── packages/
    └── web/
        ├── AGENTS.md               loaded when this area is read
        └── src/
            └── app.ts              read target
```

Nested files are loaded nearest-first and deduplicated while their instruction entry remains in model-visible history. Reading the same area again does not normally inject them again. If compaction or a revert removes that entry, a later read can load the file again.

Edits to a nested file are not detected automatically after it loads. Start a new session when updated text must apply immediately.

## Ordering

The selected agent or provider system prompt is sent first. OpenCode then assembles initial instructions in this order:

```text
1. Agent or provider system prompt
2. Code Mode tool guidance, when enabled
3. MCP server, reference, and skill guidance
4. Global and project AGENTS.md files, then configured instructions
5. Built-in date and environment context
6. Session-specific instruction entries supplied through the API
```

These sources are combined rather than used as overrides. Nested `AGENTS.md` files discovered later are added to session history in discovery order.

## Updates

Edit a global or upward-discovered `AGENTS.md` while a session is running to update its guidance.

```bash
$ printf '\n- Run the integration suite before committing.\n' >> AGENTS.md
```

Before the next model request, OpenCode detects the change and adds an instruction update before delivering pending input:

```text
AGENTS.md changes
→ instruction update
→ next prompt
```

- Removing every ambient `AGENTS.md` tells the session that the previous ambient instructions no longer apply.
- A temporary read failure preserves the last known instructions instead of treating them as deleted.
- Moving a session retains its instruction state, so guidance at the destination is introduced as an update.
- Committing a session revert clears its instruction state and reloads instructions before the next prompt.

Instruction values remain privileged. Clients can see which sources changed, but not their contents.

## Configuration

Use the `instructions` array to add files, glob patterns, or HTTP(S) URLs alongside discovered `AGENTS.md` files:

```jsonc title="opencode.jsonc"
{
  "$schema": "https://opencode.ai/config.json",
  "instructions": [
    "CONTRIBUTING.md",
    "docs/guidelines/*.md",
    "~/rules/opencode.md",
    "https://example.com/instructions.md",
  ],
}
```

Configured instructions load after `AGENTS.md` files, in the order they are listed. Entries from every config document are combined.

| Entry                   | Resolution                                                           |
| ----------------------- | -------------------------------------------------------------------- |
| Relative path or glob   | Searched in each directory from the workspace up to the project root |
| `~/` path               | Resolved from your home directory                                    |
| Absolute path           | Used as written; the file name may be a glob                         |
| `http://` or `https://` | Fetched when config loads, with a five-second timeout                |

- Local files update like `AGENTS.md` when they change. New files matching a glob load on the next config change.
- Missing files are skipped. A URL that cannot be fetched is skipped, or keeps its last fetched content.
- With `OPENCODE_DISABLE_PROJECT_CONFIG=1`, or when the workspace is outside the project, relative entries resolve against the global config directory.

A connected [OpenCode Console](/console) workspace can also share instructions.

See [Config](/config) for configuration locations and precedence.
````
</details>


### [98] ASSISTANT · 10:21:32
<details><summary>Reasoning</summary>

Answer concisely: global ~/.config/opencode/AGENTS.md, project root and nested. On their machine, C:\Users\shank\.config\opencode\AGENTS.md. Note existing CLAUDE.md fallback (they have C:\Users\shank\.claude\CLAUDE.md which is being loaded now apparently — the instructions block showed it). Also `instructions` config array for extra files/globs/URLs. And mention subagents/agents.md confusion? They said "agents.md files" — likely AGENTS.md instruction files. Could also briefly note: if they mean custom *agents* (agent definitions), those are markdown files in ~/.config/opencode/agent/ or project .opencode/agent/. Worth a one-line disambiguation since "custom agents" could mean that.

Keep it tight.

</details>

Two different things depending on what you mean — the doc name is `AGENTS.md` (plural instructions), but "custom agents" is a separate feature.

**If you mean `AGENTS.md` instruction files:**

- **Global:** `C:\Users\shank\.config\opencode\AGENTS.md` — applies to every project. This is the one for "always do X" rules.
- **Project root:** `AGENTS.md` in the repo → commit it so the whole team gets it.
- **Nested:** any subdirectory, e.g. `packages/web/AGENTS.md`. Loaded when the agent touches that area.
- **Fallback:** where there's no `AGENTS.md`, it reads `CLAUDE.md` — including `~\.claude\CLAUDE.md` globally (which is what's feeding me your graphify note right now).
- **Extra files/globs/URLs:** via the `instructions` array in `opencode.json`:

```jsonc
{
  "instructions": ["CONTRIBUTING.md", "docs/guidelines/*.md", "~/rules/opencode.md"]
}
```

Scope works upward from the workspace to your home dir, so four files can stack at once; they're concatenated, not overridden.

**If you mean custom *agents* (subagent definitions with their own model/prompt):** those are markdown files with frontmatter in `C:\Users\shank\.config\opencode\agent\<name>.md` (global) or `.opencode\agent\<name>.md` (project).

Want me to set up the global one for you with the graphify rule migrated into it?


### [106] IDLE · 10:21:39

### [110] USER · 10:26:52

i want to create global AGENTS.md files, whihc i can call on command when i need them, not project specific


### [111] ASSISTANT · 10:26:52
<details><summary>Reasoning</summary>

The user wants global AGENTS.md files they can call on command when needed — not always-loaded. Key nuance: AGENTS.md is always loaded (ambient), so "call on command" isn't how AGENTS.md works. What they want is likely one of:

1. **Skills** (`~/.config/opencode/skill/<name>/SKILL.md`) — loaded on demand when the model decides, or invoked with `/skill-name`. Skills are progressive disclosure: only name+description in context, body loaded when triggered. This is the right answer for "call on command."
2. **Commands** (`~/.config/opencode/command/<name>.md`) — slash commands invoked explicitly with `/name`. But commands are prompts you inject; they don't hold persistent guidance well... actually a command can reference a file.
3. **Agents** (`~/.config/opencode/agent/<name>.md`) — switchable personas with their own prompt, invoked via @mention or Tab.
4. **`instructions` config array** — but that's always loaded, not on command.

So the honest answer: AGENTS.md is always-on by design; for on-demand, use skills (auto-triggered by description + explicitly invocable) or commands (explicit `/foo`).

The user's existing setup already has skills: ~/.claude/skills/graphify with description-based triggering. So they're familiar with skills.

I should clarify and recommend. Maybe ask a clarifying question? The instruction says use question tool when ambiguous. Here it's somewhat ambiguous whether they want slash-command invocation or auto-trigger. I could explain the mapping and recommend skills, then offer to build it.

Given they said "call on command when I need them", both skills (auto + explicit) and commands (explicit only) fit. Best: explain the difference briefly and let them pick, or just recommend skills with explicit `/name` invocation which covers both.

Let me verify the skills docs for exact paths on OpenCode V2 and whether `/skill-name` invocation works. Let me fetch https://opencode.ai/docs/skills/ and maybe commands.

Let me fetch both in parallel via execute? webfetch is a direct tool; I can call twice in one block.

</details>

**Tool call `webfetch`** — status: `completed`

Input:

```json
{
  "format": "markdown",
  "url": "https://opencode.ai/docs/skills/"
}
```

Output:

<details><summary>Show tool output</summary>

````text
# Skills

Create a skill to give an agent reusable instructions for a specific task. Put a `SKILL.md` file in `.opencode/skills/<skill-id>` and describe when to use it in `description`.

```markdown title=".opencode/skills/git-release/SKILL.md"
---
name: Git Release
description: Prepare release notes, version bumps, and GitHub releases
---

## Workflow

1. Read `references/release-policy.md`.
2. Summarize merged changes since the previous tag.
3. Propose the version bump before changing files.
4. Run `scripts/changelog.ts` only after the user approves the version.
```

OpenCode advertises this skill when it is relevant. The agent can then load its instructions with the `skill` tool instead of adding every skill to every prompt.

## Create

Keep related scripts, references, and templates beside `SKILL.md`:

```text
.opencode/skills/
└── git-release/
    ├── SKILL.md
    ├── scripts/
    │   └── changelog.ts
    └── references/
        └── release-policy.md
```

Paths written inside the skill are relative to the directory containing `SKILL.md`. The directory form is recommended because it gives supporting files a private base directory.

## Discovery

OpenCode automatically searches these locations:

| Scope                 | Sources                                |
| --------------------- | -------------------------------------- |
| Global                | `~/.config/opencode/skills`            |
| Global compatibility  | `~/.claude/skills`, `~/.agents/skills` |
| Project               | `.opencode/skills`                     |
| Project compatibility | `.claude/skills`, `.agents/skills`     |

For project sources, OpenCode searches from the current directory to the filesystem root and includes matching directories at every level.

Each source can contain either form:

```text
skills/
├── review.md
└── git-release/
    └── SKILL.md
```

- Markdown files must be at the source root, such as `skills/review.md`.
- Files named exactly `SKILL.md` can be nested in grouping directories, such as `skills/git-release/SKILL.md` or `skills/teams/release/SKILL.md`.
- A directory containing `SKILL.md` is one skill. OpenCode does not search inside it for more skills.
- Hidden files and directories and `node_modules` are skipped.
- Search stops six directories below the source root.

## Sources

Add more local directories or HTTP catalogs with the `skills` array in any `opencode.json` or `opencode.jsonc`:

```jsonc title="opencode.jsonc"
{
  "$schema": "https://opencode.ai/config.json",
  "skills": [
    "./team-skills",
    "~/shared/opencode-skills",
    "/opt/company-skills",
    "https://example.com/opencode/skills/",
  ],
}
```

| Value | Resolution |
| ----- | ---------- |
| Relative path | From the active OpenCode working directory, not the config file |
| `~/` path | From the current user's home directory |
| Absolute path | Used as written |
| `http://` or `https://` URL | Loaded as an HTTP catalog |

Every discovered config file contributes its entries. `skills` arrays are combined rather than replaced.

A connected [OpenCode Console](/console) workspace can also share skills.

## Catalogs

An HTTP catalog is a base URL with an `index.json` file:

```json title="index.json"
{
  "skills": [
    {
      "name": "git-release",
      "version": "3",
      "files": ["git-release.md", "references/release-policy.md"]
    }
  ]
}
```

For that entry, OpenCode downloads each file from `<base-url>/git-release/<file>`.

| Rule | Requirement |
| ---- | ----------- |
| Paths | Must be safe, relative, and same-origin |
| Entry file | Include `SKILL.md` or `<name>.md`, such as `git-release.md` |
| Updates | Increment `version` when files change so OpenCode refreshes its cache |

Each downloaded skill directory becomes a source root named after the entry, so both `git-release.md` and `SKILL.md` have the ID `git-release`.

## Frontmatter

Use frontmatter to name the skill and control where it appears:

```markdown title="SKILL.md"
---
name: Git Release
description: Prepare a repository release
metadata:
  opencode/autoinvoke: false
---

Prepare the changelog, version bump, tag, and release notes.
```

| Field                          | Behavior                                                          |
| ------------------------------ | ----------------------------------------------------------------- |
| `name`                         | Display name; defaults to the path-derived ID                     |
| `description`                  | Summary used to show the skill to the model                       |
| `metadata.opencode/autoinvoke` | Set to `false` to omit the skill from the model's available list  |
| `disable-model-invocation`     | Set to `true` for the same effect as `opencode/autoinvoke: false` |

All frontmatter is optional at runtime. Add a clear `description` when the model should discover the skill; skills without one are not advertised.

`opencode/autoinvoke: false` only hides the skill from the model's available list. The skill remains registered and can still be loaded explicitly by ID. When both `disable-model-invocation` and `opencode/autoinvoke` are set, `opencode/autoinvoke` wins. V2 accepts portability fields such as `license` and `compatibility` but does not interpret them.

## IDs

The file path determines the skill ID. The frontmatter `name` is only a display label.

| File                              | ID            |
| --------------------------------- | ------------- |
| `<source>/git-release.md`         | `git-release` |
| `<source>/git-release/SKILL.md`   | `git-release` |
| `<source>/teams/release/SKILL.md` | `release`     |

IDs are exact and case-sensitive. For portable skills, use a unique lowercase kebab-case ID of 1–64 characters and keep it aligned with the directory name:

```text
^[a-z0-9]+(-[a-z0-9]+)*$
```

V2 currently does not enforce this pattern, the 1–64 character recommendation, a match between `name` and the directory, or a maximum description length.

## Precedence

Skills are selected by ID. If two sources define `git-release`, the source registered later supplies the skill that OpenCode loads:

```text
~/.config/opencode/skills/git-release/SKILL.md  ← lower precedence
.opencode/skills/git-release/SKILL.md           ← loaded
```

Sources are registered from lower to higher precedence:

1. Built-in skills
2. `.claude/skills`, global first and then from the farthest ancestor toward the current directory
3. `.agents/skills`, global first and then from the farthest ancestor toward the current directory
4. `~/.config/opencode/skills`
5. Project `.opencode/skills`, from the farthest ancestor toward the current directory
6. Explicit `skills` config entries, in config priority and array order

Avoid duplicate IDs unless you intend to override an earlier skill.

## Loading

At each model step, OpenCode lists permitted skills that have a description and do not set `opencode/autoinvoke` to `false`. The list includes only the ID, name, and description, not the full Markdown body.

The model loads a skill by calling the `skill` tool with its exact ID:

```json title="skill tool input"
{
  "id": "git-release"
}
```

OpenCode then:

1. Selects the current definition for that ID.
2. Checks the selected agent's `skill` permission.
3. Adds the Markdown body, without frontmatter, to the conversation.
4. Provides the skill's base directory and a sample of up to ten supporting file paths.

To load a skill yourself, mention it in your prompt as `@skill-id`.

Supporting file contents are not loaded automatically. The agent reads them when the skill directs it to do so. The file sample is available for directory-based `SKILL.md` skills; flat Markdown skills do not receive a neighboring file list.

## Permissions

Use the `skill` action and the skill ID as the resource. Rules run in order, and the last matching rule wins:

```jsonc title="opencode.jsonc"
{
  "permissions": [
    { "action": "skill", "resource": "*", "effect": "allow" },
    { "action": "skill", "resource": "internal-*", "effect": "deny" },
    { "action": "skill", "resource": "experimental-*", "effect": "ask" },
  ],
}
```

| Effect | Behavior |
| ------ | -------- |
| `allow` | Advertises and loads matching skills without approval |
| `ask` | Advertises matching skills and asks before loading them |
| `deny` | Hides matching skills from the model and rejects loading |

Place the same rules under `agents.<id>.permissions` to apply them only to one agent.

## Troubleshooting

For example, this skill's ID is `release`, not its frontmatter name `Git Release`:

```text
.opencode/skills/release/SKILL.md
                      └─ ID: release
```

If a skill is missing or loads the wrong content:

1. Confirm the file is either a root-level `*.md` or a nested file named exactly `SKILL.md`.
2. Check the path-derived, case-sensitive ID rather than the frontmatter `name`.
3. Add a `description` if the model should discover the skill.
4. Check `opencode/autoinvoke` and the selected agent's `skill` permissions.
5. Look for a later source that defines the same ID.
6. For HTTP catalogs, verify `index.json`, same-origin file paths, and a changed `version`.
````
</details>

**Tool call `webfetch`** — status: `completed`

Input:

```json
{
  "format": "markdown",
  "url": "https://opencode.ai/docs/commands/"
}
```

Output:

<details><summary>Show tool output</summary>

````text
# Commands

Create `.opencode/commands/review.md` to turn a prompt into `/review`:

```md title=".opencode/commands/review.md"
Review $ARGUMENTS for bugs and missing tests.
```

Run it from the TUI with a target:

```text
/review src/auth.ts
```

OpenCode submits `Review src/auth.ts for bugs and missing tests.` as a user prompt.

## Markdown

Put global commands in `~/.config/opencode/commands/` and project commands in `.opencode/commands/`.

```text
~/.config/opencode/commands/review.md
.opencode/commands/review.md
```

Only `.md` files are discovered. Nested paths become command names with `/` separators:

```md title=".opencode/commands/team/review.md"
Review $ARGUMENTS using the team's checklist.
```

Run the nested command as `/team/review src/auth.ts`. The legacy singular directory `command/` is also discovered,
but use `commands/` for new files.

Add YAML frontmatter when the command needs metadata. The trimmed Markdown body is always the prompt template.

```md title=".opencode/commands/review.md"
---
description: Review code for correctness
agent: plan
model: anthropic/claude-sonnet-5-5#high
---

Review $ARGUMENTS. Report bugs first.
```

## JSON

Define commands under `commands` in any OpenCode JSON or JSONC [configuration file](/config). Each command requires a
`template`.

```jsonc title="opencode.jsonc"
{
  "$schema": "https://opencode.ai/config.json",
  "commands": {
    "review": {
      "description": "Review code for correctness",
      "template": "Review $ARGUMENTS. Report bugs first.",
    },
  },
}
```

## Fields

Markdown frontmatter and JSON entries accept the same fields, except that Markdown gets `template` from the file body.

| Field | Required | Behavior |
| --- | --- | --- |
| `template` | JSON only | Prompt template. |
| `description` | No | Text shown in command lists and discovery. |
| `agent` | No | Agent selected when the command runs. |
| `model` | No | Model override in `provider/model` or `provider/model#variant` format. |
| `subagent` | No | `true` runs in a background child session; `false` forces the current session. |
| `subtask` | No | Deprecated alias for `subagent`. |

For example, this JSON command sets every current optional field:

```jsonc title="opencode.jsonc"
{
  "commands": {
    "audit": {
      "template": "Audit $ARGUMENTS.",
      "description": "Audit a package",
      "agent": "general",
      "model": "anthropic/claude-sonnet-5-5#high",
      "subagent": true,
    },
  },
}
```

Do not put `template` in Markdown frontmatter; the body supplies it.

## Arguments

Use `$ARGUMENTS` for the complete argument string exactly as entered.

```md title=".opencode/commands/component.md"
Create a typed React component named $ARGUMENTS.
```

For `/component Account Settings`, the placeholder becomes `Account Settings`.

## Positions

Use `$1`, `$2`, and higher numbers for parsed positional arguments. Single or double quotes group words and are removed.

```md title=".opencode/commands/check.md"
Check $1. Focus on $2.
```

For `/check src/auth.ts "error handling"`, `$1` becomes `src/auth.ts` and `$2` becomes `error handling`.

The highest-numbered placeholder consumes its argument and everything after it. Missing positions become empty strings.

```md title=".opencode/commands/compare.md"
Compare $1 with $2.
```

For `/compare api stable branch`, OpenCode submits `Compare api with stable branch.`

## Fallback

When a template has no `$ARGUMENTS` or positional placeholder, OpenCode appends non-empty arguments after a blank line.

```md title=".opencode/commands/explain.md"
Explain this code clearly.
```

For `/explain src/cache.ts`, the prompt becomes:

```text
Explain this code clearly.

src/cache.ts
```

## Shell

Wrap a shell command in `!` followed by backticks to insert its output before the prompt is submitted.

```md title=".opencode/commands/review-diff.md"
Review this diff:

!`git diff --stat && git diff`
```

OpenCode runs each block with the configured shell in the active project location and inserts its combined output.
Argument placeholders are expanded first:

```md title=".opencode/commands/history.md"
Summarize these commits:

!`git log --oneline -$1`
```

For `/history 5`, the shell receives `git log --oneline -5`. Do not place untrusted arguments inside shell blocks.

<Callout type="warning">
  Shell blocks run when OpenCode evaluates the command, outside the agent's tool permission flow. Only use commands from
  sources you trust.
</Callout>

## Attachments

Stored templates do not expand `@path`; it remains ordinary prompt text.

```md title=".opencode/commands/readme.md"
Review @README.md.
```

To attach a file, add it through the composer when invoking the command. OpenCode preserves those composer attachments
when it submits the expanded prompt.

## Execution

Commands expand arguments and shell blocks before submitting a durable user prompt. They run in the current session by
default.

```md title=".opencode/commands/plan.md"
---
agent: plan
---

Plan $ARGUMENTS.
```

Running `/plan migration` switches the current session to `plan` before submitting the prompt.

Model selection follows these rules:

1. A command `model` overrides every other model.
2. Otherwise, the selected command agent's configured model overrides the model active at invocation.
3. Otherwise, the current session model remains active.

For example, this command selects both its agent and an explicit model:

```md title=".opencode/commands/design.md"
---
agent: plan
model: openai/gpt-6.1-sol#high
---

Design $ARGUMENTS.
```

## Background

Set `subagent: true` to run a command in a background child session.

```md title=".opencode/commands/audit.md"
---
description: Audit changes
agent: general
subagent: true
---

Audit $ARGUMENTS for bugs and missing tests.
```

The parent stays available and keeps its agent and model. OpenCode sends the child's result or failure back to the parent
when the child finishes.

| Value | Behavior |
| --- | --- |
| `true` | Always use a child, even when the selected agent has `mode: primary`. |
| `false` | Always use the current session, even when the selected agent has `mode: subagent`. |
| Omitted | Use a child only when the selected agent has `mode: subagent`. |

The child uses the command model, then the selected agent's model, then the parent's model. Legacy `subtask` remains
accepted; if both fields are present, `subagent` wins.

```yaml
subagent: false
subtask: true
```

This example runs in the current session because `subagent` takes precedence.

## Loading

Markdown and JSON commands share one registry. Later sources replace earlier commands with the same name.

```text
~/.config/opencode/commands/review.md   # Lower priority
.opencode/commands/review.md           # Replaces the global command
```

Project sources take precedence over global sources, and nearer project sources take precedence over ancestor sources.
A custom definition can also replace an earlier built-in command. OpenCode reloads command files and configuration changes
automatically.

```md title=".opencode/commands/review.md"
Review only the staged changes: !`git diff --cached`
```

Saving this file updates `/review` without restarting OpenCode.
````
</details>


### [125] ASSISTANT · 10:27:00
<details><summary>Reasoning</summary>

Now answer. The key point: AGENTS.md is always-on, never "on command". For on-demand global guidance, use **skills** (auto-advertised + explicit `@skill-id` / `/` invocation) or **commands** (`/name`). Note skills can be invoked explicitly by mentioning `@skill-id`, and `disable-model-invocation: true` hides it from the model so it's *only* callable by you — that's exactly "call on command."

Wait — the docs say `opencode/autoinvoke: false` hides from the model list but skill "remains registered and can still be loaded explicitly by ID." And "To load a skill yourself, mention it in your prompt as `@skill-id`." So yes: set `disable-model-invocation: true` → only you trigger it.

So recommend: global skills at `C:\Users\shank\.config\opencode\skills\<id>\SKILL.md`.

Also mention their existing ~/.claude/skills already works (graphify). And commands at ~/.config/opencode/commands/<name>.md if they want a literal `/name`.

Present a clear comparison table, then a concrete recommendation, then offer to set one up. Keep concise-ish but useful. Maybe offer to build a demo skill now — ask which.

I'll give: 3 options ranked. Then a "here's the recommended setup" with file tree and example. Then offer.

Should I use the question tool? Could be nice, but a simple offer at the end is fine. Actually the harness nudges using question for choices. I'll just ask inline — it's a follow-up, not blocking.

Actually, better UX: explain, then offer to create it. Keep it tight.

</details>

Short answer: `AGENTS.md` can't do that — it's always-on by design. It's ambient context, loaded every session and never unloaded. What you want is a **skill**, which is the "call it when I need it" mechanism.

**The three options:**

| Mechanism | Location | How it's triggered |
|---|---|---|
| `AGENTS.md` | `~\.config\opencode\AGENTS.md` | Always. Every session, no way to opt out. |
| **Skill** | `~\.config\opencode\skills\<id>\SKILL.md` | Auto only when relevant, *or* you invoke it by name |
| **Command** | `~\.config\opencode\commands\<name>.md` | Only when you type `/name` |

**Skills are the right fit** because they have two modes:

- **Discoverable** — I see the name + description in my tool list and load the body when it matches. Your `graphify` and `self-*` skills already work this way (they live in `~\.claude\skills`, which OpenCode also reads).
- **Manual-only** — set `disable-model-invocation: true` in frontmatter and I can't see it at all. It only loads when you call it.

So a global skill, manual-only, looks like:

```text
C:\Users\shank\.config\opencode\skills\my-rules\
└── SKILL.md
```

```markdown
---
name: My Rules
description: My personal standards for X
disable-model-invocation: true
---

# Rules

- Whatever you want here
```

Then you call it with `/my-rules` or by mentioning `@my-rules` in a prompt.

**The catch on `/name`:** slash commands and skills are separate registries. If you want a literal typed `/my-rules` in the TUI, that's a *command* file — `~\.config\opencode\commands\my-rules.md` — whose body just says "Load and follow the `<id>` skill."

**My recommendation:** one directory per topic under `~\.config\opencode\skills\` (e.g. `coding-standards`, `writing-style`, `deployment-checklist`), each manual-invoke unless you *want* it auto-firing. Grouping several topics into one giant AGENTS.md defeats the purpose — you'd be paying the token cost every session anyway.

Want me to scaffold the global `skills/` directory with a starter skill so you can see the pattern? Just tell me the first topic.


### [133] IDLE · 10:27:12
