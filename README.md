# Bible Words

Bible Words is a peaceful, Bible-based browser game where Jesus circles the
globe and spreads Gospel words to every region.

## Play locally

This project is dependency-free. Open `index.html` directly in a browser, or
serve the folder with any static web server:

```bash
python3 -m http.server 8080
```

Then visit `http://localhost:8080`.

## Controls

- `Left Arrow` / `Right Arrow` or `A` / `D`: move around the globe
- `Space` or `Enter`: send the current Gospel word
- Pointer/touch: aim around the globe and tap to send a word
- On-screen buttons are available for mobile and tablet play

## Objective

Line up Jesus with each glowing region and send Gospel words such as Grace,
Love, Faith, Hope, Peace, Truth, Light, Mercy, Joy, Life, Gospel, and Kingdom.
Each reached region reveals an encouraging Bible reference. Reach all six
regions to complete the mission.

## Design customization

The main palette lives in `styles.css` under the `:root` CSS variables. Replace
those values with the supplied palette when the source palette file is available.

The current logo is a CSS-rendered mark in `index.html` and `styles.css`. To use
an exported logo image instead, place it in `assets/` and swap the `.brand-mark`
markup for an `<img>` element pointing to that file.
