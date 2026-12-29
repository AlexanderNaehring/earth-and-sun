# Erde und Sonne / Earth and Sun

Interactive 3D explainer for kids aged 6-8, in German and English.

Live: https://alexandernaehring.github.io/earth-and-sun/

- **Day and night** (`#day`): spin the Earth, visit friends in Germany, Japan and Brazil, see their sky and clock.
- **Seasons** (`#seasons`): push the Earth around the Sun, compare Germany with South Africa, stand the Earth upright to make the seasons disappear.
- **Quiz** (`#quiz`): six questions, some answered by moving the Earth.

## Run

Open `index.html` in a browser. No server, build or internet needed.

The read-aloud button only appears if the device has a voice for the chosen language.

## Files

| File | Content |
| --- | --- |
| `js/texts.js` | All texts, German and English |
| `js/astro.js` | Geometry: Sun height, day length, seasons |
| `js/stage.js` | 3D scene (three.js) |
| `js/pictures.js` | Faces and sky pictures (2D canvas) |
| `js/app.js` | State, controls, panel, quiz |
| `vendor/` | three.js, land outlines, font; regenerate with `npm install && npm run vendor` |

`npm test` checks the geometry (Node 22+, no install needed).

## Simplifications

- Sizes and distances are not to scale; the app says so.
- Day and night is shown at an equinox, so day and night are equally long everywhere.
- Clock times use fixed standard time zones, without daylight saving.
- In the seasons view the Earth's own spin is paused, and seasons follow calendar months (summer = June to August in the north).

## Licences

This project is MIT licensed, see `LICENSE`. The bundled third-party files keep their own licences: three.js (MIT), Natural Earth via world-atlas (public domain / ISC), Baloo 2 (OFL 1.1). Licence texts for three.js and Baloo 2 are in `vendor/`.
