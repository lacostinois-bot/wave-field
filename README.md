# Wave Field

An interactive toy that bends a pattern (grid, lines, points, circles, hexagons, rays, spiral, triangles, crosses) with a travelling wave, and exports seamless looping GIFs.

## Run it

Double-click `index.html`. It opens in any modern browser (Chrome, Firefox, Safari, Edge). No install, no server and no build step needed.

If you'd rather serve it (for example to open it on your phone over Wi-Fi), run this from this folder:

```
python3 -m http.server 8000
```

then open http://localhost:8000.

## Files

- `index.html`: page layout and controls
- `style.css`: styling, light and dark themes
- `wave-field.js`: geometry, wave maths, drawing, and the built-in GIF encoder (no libraries)

## Notes

- The Archivo font loads from Google Fonts. Offline, the page falls back to your system font and works the same.
- Settings are remembered in your browser (localStorage). **Reset** restores the defaults.
- **Export GIF** renders one seamless loop with optional motion blur (samples per frame and shutter angle, as in the Processing GIF template) and 2× supersampling. **Save GIF** downloads the file.
- **Export PDF** / **Export SVG** save the moment on screen as a vector PDF or SVG (Square 210 × 210 mm, A3, A4 or A5, portrait or landscape) that you can print or open in Illustrator or Inkscape. Pause first to pick the moment; the dashed box on the picture shows the page area.
- Space bar pauses and resumes the animation.

## The wave

Plane wave: each point is displaced by `u = a · sin(2π (r · d̂) / k − 2π f t)`, where `d̂` is the travel direction.
Point source: `u = a · sin(2π |r − r₀| / k − 2π f t)`, optionally faded by `√(k / |r − r₀|)`.

The displacement is applied across the direction of travel (Transverse), along it (Along), or both at once in a circle (Orbit).
