# Link preview: source

These files draw `docs/images/social-preview.png`, the picture that a link to the repository shows:

```bash
NODE_PATH=<a node_modules folder with playwright> node docs/images/src/social-preview/render.js
```

It needs the `playwright` package and Google Chrome. `OUT=<folder>` writes the picture to that folder instead.

- `scenes.js`: what the picture shows, its words included. Change the picture here.
- `images.html`: the page with the picture. Open it in a browser to see it.
- `draw.js`: the drawing kit: boxes, projection and the name.
- `tokens.css`: colors, font and the angle of view.
- `glyphs.js`: the outlines of the letters in the name.

The font is Lexend, under the SIL Open Font License in `Lexend-OFL.txt`.
