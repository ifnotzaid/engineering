# Portfolio

Software engineering portfolio of Zaid Husam Eddin: https://ifnotzaid.github.io/engineering/

Plain HTML, CSS and a little JavaScript, with no build step and no libraries. The page works without JavaScript; the scripts only add motion:

- `live.js`: the headline, the two opening scenes, logs that play back at their recorded speed, and scroll effects.
- `scene.js`: the evening scene from the bank assistant, drawn on a canvas.
- `motion.js`: the pause button. It follows the system's "reduce motion" setting until somebody presses the button.

```
python -m http.server 5187
```

- The screenshots and logs were recorded from the live demos on December 24, 2026.
- The font is Instrument Sans, under the SIL Open Font License (`fonts/LICENSE.txt`). The digits on the lamp scene are Anybody, under the same license (`fonts/LICENSE-anybody.txt`).

To add another project, copy one `<li>` in the "Smaller projects" list in `index.html`.
