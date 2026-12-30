# The trailer

One command makes both files, `docs/images/trailer.webp` for the README and `.scratch/trailer.mp4` for posts, which git ignores:

```bash
python3 docs/images/src/trailer/make_trailer.py
```

It takes a few minutes and needs a network connection, Python 3.12 or newer, Google Chrome, and `git`, `ffmpeg` (with libx264) and `img2webp` (from libwebp) on the PATH. Everything else goes into a temporary folder, which the script deletes at the end.

## Files

- `make_trailer.py`: the command. Size, frame rate and quality of the WebP are constants at its top.
- `film/trailer-film.js`: the scenes. `SCENE` holds the second at which each one starts.
- `film/flat-pack-drawing.js`: how a board, a letter, a peg or a printed line is drawn.
- `film/tokens.css`: colors, font and sizes.
- `film/name-glyphs.js`: the outlines of the letters in READWHEN, taken from Lexend.
- `film/trailer.html`: the page with the film. Open it in a browser to watch the film in a loop; `trailer.html#4.5` stops at second 4.5.

## Credits

The film is made with [Cinetic](https://github.com/Leonxlnx/cinetic) by Leonxlnx, under the MIT License. The command fetches it at a fixed commit and uses its exporter; this repository holds no copy of its code.

The font is [Lexend](https://github.com/googlefonts/lexend), under the SIL Open Font License in `film/Lexend-OFL.txt`.
