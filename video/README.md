# PillPath demo video

A 1:57 captioned cut with music and no voiceover, rendered with [Remotion](https://www.remotion.dev) from real
recordings of the Android app. Source: [`src/Demo.tsx`](src/Demo.tsx).

The app scenes were recorded on an Android 15 emulator with **airplane mode on** (the airplane icon is in the status
bar of every app scene). Each scene is trimmed at its start and end, the cold start skips about 18 seconds of the
emulator's splash screen (a phone opens the app in about a second), and the visit-sheet scroll runs at 1.3x.
Nothing else is sped up or staged. The command-line scene shows the real output of `queries/talk-to-whom.cypher` on `data/pillpath.rl`, with
long rows shortened.

## Rebuild it

1. Install `PillPath.apk` on an emulator, turn on airplane mode, open the app once and let it finish loading.
2. `python capture/record.py boot today finding doctors canhave map` records the scenes into `public/clips/`
   (needs `websocket-client` and the emulator on `adb`).
3. `python capture/webshot.py` takes the two web stills into `public/stills/` (needs Playwright and Chrome).
4. Put the music at `public/music/discover.mp3`: "Discover" from [Mixkit](https://mixkit.co), used under the
   [Mixkit Free License](https://mixkit.co/license/#musicFree).
5. `npm ci && npm run render` writes `out/pillpath-demo.mp4`.

Font: Atkinson Hyperlegible Next (SIL Open Font License), as in the app.

## Thumbnails

`npx remotion still src/index.ts ThumbDevpost` (1500x1000) and `ThumbYouTube` (1280x720), from three frames of the
recordings saved in `public/thumb/`. Copies are in [`docs/submission/`](../docs/submission/).

## Gallery images

`GalleryToday`, `GalleryPath`, `GalleryDoctors`, `GalleryCanHe`, `GalleryMap` (Stills, 1500x1000) and `GalleryRelate`
(render `--frame=199 --scale=0.78125`). Each puts a screen beside an excerpt of the query in `queries/` that draws it.
The web image is a 3:2 crop of `public/stills/web-relate.png`. Copies are in [`docs/submission/gallery/`](../docs/submission/gallery/).
