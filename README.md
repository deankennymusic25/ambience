# Ambience

Mix ambient sounds, save presets and track daily check-ins and weekly reflections.

## Run locally

Serve the checkout with `python3 -m http.server 8792 --bind 127.0.0.1` and open http://127.0.0.1:8792/. Static hosting keeps data in this browser only. The older noisli.html address forwards to the same mixer. Run `node test.mjs` with Node 24 for regression checks.

## Private sync

The private hosted build uses ChatGPT Sites identity and an R2 binding named BUCKET. Run `node build.mjs` to generate worker/index.js, then package it as a Sites ES module with the private access policy and R2 enabled. Only deploy behind the Sites identity gateway. The worker trusts the user ID supplied by that gateway. No API keys are needed in the browser.

Open the same private URL and sign in with the same account on each device. Check-ins, reflections and built-in sound presets sync on save, reconnect, return to the app and every 30 seconds while visible. For edits to the same date the newest timestamp wins. Local changes persist during outages. Wait for the synced message before switching devices. Uploaded sounds and mixes containing them stay local. Data saved on other origins, including localhost, stays there. Use a personal browser profile because site data remains on the device.

## Playback

Start audio with a tap and leave the Sounds page open. Native audio loops and supported media session controls allow screen-off playback where the operating system permits it. The timer checks wall-clock time when the browser resumes. A suspended browser can delay the fade or stop. System sleep, closing the page and OS interruptions can stop playback. Some mobile browsers control volume at device level. External recordings require a network connection.
