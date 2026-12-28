# Simple Calculator

Live site: [https://peterkuo.github.io/simple-calculator/](https://peterkuo.github.io/simple-calculator/) · Directory: [Web Apps by TaiOne](https://peterkuo.github.io/webApps/)

An extra-large, zero-clutter grocery paper-tape calculator designed for older adults and everyday market checkouts on phones, tablets, and desktops.

## Features

- **Focused keypad**: Large monospace `0–9`, `.`, `+ − × ÷`, `=`, and a prominent **Back** button — no scientific keys, memory registers, or nested modes.
- **Scrollable paper tape**: Every completed calculation (`120 + 85 + 60 = 265`) stays visible on the tape above so you can verify items immediately if interrupted.
- The last 60 completed entries are shared across tabs. Each open tab keeps its own keypad input. Reopening the calculator loads the last saved calculation. If saving fails, a warning remains until the next successful save.
- **Continued arithmetic** uses the exact fraction. An ≈ mark identifies a rounded result. Very small values show extra decimal places so a nonzero amount stays visible.
- **Double-confirm AC with Undo**: **AC** is positioned away from the number pad, requires two taps to clear active work, and provides an immediate **Undo clear** recovery button.
- **Optional voice readout**: Toggle spoken digits, operators, and totals via Web Speech Synthesis (muted by default; degrades silently if unsupported).
- **100% local & offline**: No accounts, no tracking of calculations, no runtime CDNs, and works offline or from a single downloaded `offline.html` file.

## Page views

On the official site, [GoatCounter](https://www.goatcounter.com/help/privacy) counts online page visits under the fixed path `/simple-calculator/`. The request uses a fixed title and a random cache buster. It excludes URL parameters, fragments, user input, and actions. Local previews, offline launches, and downloaded files skip counting.

## Updates and offline use

Browser tabs check for a new release each time you open or reload the page. An installed app keeps a separate copy. Use **? → Check for updates and install** in the installed app to upgrade it.

With the page focused, use `Ctrl+S`, `⌘S`, or **? → Download offline HTML** to save a fixed standalone HTML copy that works directly via `file://` even without internet access.

For iPhone and iPad, use Safari’s Share menu and **Add to Home Screen**. For Android phones and tablets, open Chrome’s menu and choose **Install** or **Add to Home screen**.

## Development

Use Node.js 22.15+ or 24+ and Git. Run from the project root:

```sh
node tools/icons.mjs
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node tools/state-test.mjs
node tools/preview.mjs
```

## Author and license

I write under the pen name TaiOne, which sounds like Taiwan. If these little tools make your day a bit easier, I hope they’ll bring Taiwan a little closer to your heart.

[MIT License](LICENSE) · [Handoff](docs/HANDOFF.md)
