# AutoFill Jobs — Chrome Extension

AI-powered job application autofill. One click fills every field on any ATS.

## What it does

- Detects all form fields on a job application page
- Sends field labels + your stored profile to Claude
- Fills every field intelligently — handles label mismatches, EEO fields, cover letters
- Works on Greenhouse, Lever, Ashby, Workday, iCIMS, BambooHR, Jobvite, SmartRecruiters, Taleo, and any generic HTML form

## Install (2 minutes)

1. Go to `chrome://extensions` in Chrome
2. Enable **Developer mode** (top-right toggle)
3. Click **Load unpacked**
4. Select this `autofill-jobs/` folder
5. The extension icon appears in your toolbar

## Setup

1. Click the extension icon to open the popup
2. Fill in your profile (Personal, Experience tabs)
3. Go to **Settings** → paste your Anthropic API key  
   Get one at https://console.anthropic.com (pay-as-you-go, ~$0.01 per application)
4. Navigate to any job application page
5. Click the **⚡ AutoFill** button that appears bottom-right

## Platform notes

| Platform | Support | Notes |
|---|---|---|
| Greenhouse | ✅ Full | Best support |
| Lever | ✅ Full | |
| Ashby | ✅ Full | |
| BambooHR | ✅ Full | |
| iCIMS | ✅ Full | |
| Workday | ⚡ Good | Multi-step observer keeps filling as you advance pages |
| Taleo | ⚡ Partial | Some fields need manual help |
| LinkedIn Easy Apply | ❌ | Shadow DOM — not supported yet |

## Files

```
autofill-jobs/
├── manifest.json     Extension config
├── content.js        Injected into job pages — core fill logic
├── popup.html        Profile editor UI
├── popup.js          Profile save/load logic
├── background.js     Service worker
└── profile.js        Profile schema reference
```

## Privacy

Your profile and API key are stored in `chrome.storage.local` — your browser only.
The only outbound request is to `api.anthropic.com` with your field labels + profile.
No data is stored or logged anywhere else.
