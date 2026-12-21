# Messenger Voice Downloader

Download voice messages already available in your Messenger Web session from Chrome or Microsoft Edge.

[Tiếng Việt](README.vi.md) · [Download](https://github.com/thanhduykx/messenger-voice-downloader/releases/latest) · [Report a problem](https://github.com/thanhduykx/messenger-voice-downloader/issues/new)

## Install in Chrome or Edge

1. Download the extension ZIP from Releases and extract it to a folder you will keep on your computer. You can also clone this repository.
2. Open `chrome://extensions` in Chrome or `edge://extensions` in Edge.
3. Enable **Developer mode**, choose **Load unpacked**, and select the folder containing `manifest.json`.
4. Reload any Messenger/Facebook tabs that were open before installation.
5. Open a conversation and play the voice message. Use the download button beside a detected player, or open the extension popup and select **Tải về**.

The download normally goes to your browser's Downloads folder. There is no account or API key to configure. This repository distributes an unpacked extension; it is not a Chrome Web Store listing.

## Features

- Adds a download control beside recognized audio players.
- Lists up to 50 detected audio URLs per tab in the popup.
- Handles direct audio URLs and audio blob URLs while they remain available in the page.
- **Xóa** clears the popup's list; it does not delete files you have downloaded.

## Troubleshooting

| Symptom | What to try |
| --- | --- |
| No button or an empty popup | Reload Messenger after installation, play the recording, then reopen the popup. |
| Download fails | Play the recording again to obtain a current URL. Media links and blob URLs can expire. |
| The list disappears | Detection is temporary. Navigation, tab closure, a reload or the browser suspending the extension worker can clear it. Play the message again. |
| An audio file has the wrong extension | The file is saved as received, without conversion. The guessed extension is not a codec guarantee; try a compatible media player. |
| A player is missed or a video appears | Detection uses page structure and URL/MIME heuristics. Report the browser version and steps to reproduce, with private conversation details removed. |

Messenger changes its UI and media delivery over time. Compatibility with every current layout, conversation type and recording is not verified. This extension does not recover deleted messages or provide access to media that your session cannot already load.

## Data and permissions

There is no application backend, analytics service or external API key in the source. The extension keeps detected media URLs in memory and uses your browser's download system; it does not keep a durable chat archive. Downloaded audio remains on your computer until you remove it.

- `downloads`: saves the selected media file.
- `activeTab`: supports working with the active tab.
- Messenger/Facebook and their media CDN host access: lets scripts detect media in the page. The current manifest includes Facebook pages beyond only the Messenger inbox.

Do not attach private chat screenshots, audio files, cookies or signed media URLs to public issues.

## Source layout and checks

- `interceptor.js`: observes media URLs in the page context and handles page-owned blob downloads.
- `content.js`: detects players, adds download controls and relays detected URLs.
- `background.js`: keeps the temporary per-tab list and requests browser downloads.
- `popup.*`: shows the list and download/clear actions.

There is no package installation or compilation step. For a syntax check, run `node --check` on each JavaScript file. Syntax checks do not establish live Messenger compatibility.


<!-- thanhduykx-authorship -->
## Authorship & Copyright

**Thanh Duy-Steve Author** · [@thanhduykx](https://github.com/thanhduykx)

Attribution and copyright information for original contributions is available in [AUTHORSHIP.md](AUTHORSHIP.md).
