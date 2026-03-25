# ChatBooster

ChatBooster is a lightweight Chrome extension that keeps long ChatGPT conversations feeling snappy by collapsing older turns and letting you restore them in batches.

It is a small, hackable MVP aimed at one problem: when threads get very long, ChatGPT can start to feel sluggish while scrolling, rendering, or typing.

## Features

- Activates automatically on `chatgpt.com` and `chat.openai.com`
- Waits until a conversation becomes long enough to matter
- Keeps the newest turns visible by default
- Collapses older turns to reduce page clutter
- Lets you reveal older turns gradually with `Load older`
- Lets you fully restore the thread with `Show all`
- Includes a settings popup so thresholds can be changed without editing code

## How it works

This first version uses DOM collapsing after ChatGPT has already rendered the page:

1. Detect conversation turns in the ChatGPT UI
2. Hide older turns once the thread crosses a threshold
3. Keep recent turns visible
4. Restore hidden turns in small batches on demand

This is the easiest version to ship and test.

## Settings popup

Click the ChatBooster extension icon to open a compact settings panel. From there you can:

- enable or pause boosting
- change the turn count where collapsing begins
- change how many recent turns stay visible
- change how many older turns load per click
- reset everything back to defaults

Open ChatGPT tabs react to saved settings automatically.

## Current defaults

- Starts boosting at `20` turns
- Keeps the newest `12` turns visible
- Restores `8` older turns per click

These values currently live in [content.js](/Users/jameszhao/Documents/UnderGrad/chatbooster/content.js) and are easy to tweak.

## Why this is not the final form

This repo currently hides older DOM nodes after they exist.

That can still help with layout and scroll cost, but the stronger version would intercept the conversation response before React renders the full thread. A more advanced follow-up could:

- trim older conversation nodes from ChatGPT fetch responses
- preserve enough metadata for a true paged `Load older` flow
- expose settings in a popup or options page
- support packaging for the Chrome Web Store

## Local install

1. Open `chrome://extensions`
2. Enable Developer mode
3. Click `Load unpacked`
4. Select `/Users/jameszhao/Documents/UnderGrad/chatbooster`

## Project structure

- [manifest.json](/Users/jameszhao/Documents/UnderGrad/chatbooster/manifest.json): Chrome extension manifest
- [content.js](/Users/jameszhao/Documents/UnderGrad/chatbooster/content.js): message collapsing logic
- [content.css](/Users/jameszhao/Documents/UnderGrad/chatbooster/content.css): inline banner styles
- [popup.html](/Users/jameszhao/Documents/UnderGrad/chatbooster/popup.html): extension popup markup
- [popup.css](/Users/jameszhao/Documents/UnderGrad/chatbooster/popup.css): popup interface styling
- [popup.js](/Users/jameszhao/Documents/UnderGrad/chatbooster/popup.js): storage-backed settings logic

## Roadmap

- Add fetch interception for initial conversation loads
- Add user-configurable thresholds
- Add extension icons and store assets
- Test selectors against more ChatGPT UI variants

## License

MIT. See [LICENSE](/Users/jameszhao/Documents/UnderGrad/chatbooster/LICENSE).
