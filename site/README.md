# NOID Galaxy homepage

The public [flight preview](https://noid-galaxy.pages.dev/) is a static site. The default route opens the landing page. The play button opens Odyssey at `/play/` or Afterglow at `/classic/` on devices without WebGL 2. Both are flight simulations.

## Build and preview

From the root of the repository, use Python 3.9 or newer. The packaged Odyssey file is already tracked. If you change Odyssey, first follow its [build instructions](../odyssey/README.md#build-from-source).

```sh
python game/build.py
python site/build.py
python -m http.server 8080 --bind 127.0.0.1 --directory site/dist
```

Open `http://127.0.0.1:8080/`. Use a clean output folder for a release. Deploy only `site/dist` to the Cloudflare Pages project `noid-galaxy`. The two custom hostnames are `noidgalaxy.app` and `www.noidgalaxy.app`. DNS delegation and HTTPS activation are separate from publishing the Pages build.

## Check a release

- Check the header links, mobile navigation, guide, FAQ, sound and motion controls. Sound starts off. Reduced motion pauses the scene by default.
- Start the trailer and seek to its closing title. The browser requests the four parts of the public MP4 only when the player opens. The build splits it for upload and the player rejoins the exact bytes.
- Launch a flight with and without WebGL 2. Check the 3D hangar or the classic mission screen as appropriate.
- The countdown uses UTC dates. At the end of judging it becomes a link to the project page.

The page uses Space Grotesk, the game's existing soundtrack, new AI-assisted artwork and original trailer audio. The hosted build never starts a mining job.
