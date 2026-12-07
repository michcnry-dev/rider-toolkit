# Rider Toolkit

Free calculators for mountain bikers and e-scooter riders. Works on phones, installs to the home screen, and works offline.

| Tool | What it does |
| --- | --- |
| Tire pressure | Front and rear PSI (and bar) from rider weight, wheel, tire width, setup, casing and terrain |
| Suspension sag | Target fork and shock sag in mm, plus starting air pressures, by riding style |
| Scooter range | Estimated range from battery size, weights, speed, hills and temperature |
| Charging cost | Charge time, cost per charge and riding cost per 100 km |

Settings: metric or imperial units, and currency. Everything a user enters is saved on their own device (localStorage), and nothing is sent anywhere.

## Files

```
index.html            page shell and bottom navigation
styles.css            all styling, including dark mode
app.js                tools, formulas, unit conversion, routing
sw.js                 service worker (offline support)
manifest.webmanifest  makes it installable as an app
icons/                app icons (SVG + 192/512 PNG)
```

There is no build step: what's in this folder is the app.

## Run it on your computer

```powershell
python -m http.server 8080
```

Then open http://localhost:8080.

## Publish it (free)

Any static host works. The two easiest:

**Netlify Drop** (no account setup, about 1 minute)
1. Go to https://app.netlify.com/drop
2. Drag this whole folder onto the page.
3. You get a public link like `https://something.netlify.app`. Sign up to keep it and rename it.

**GitHub Pages**
1. Create a GitHub repository and upload these files.
2. Repository → Settings → Pages → Source: "Deploy from a branch", branch `main`, folder `/ (root)`.
3. Your app appears at `https://<username>.github.io/<repo>/`.

Hosting must be HTTPS (both of these are) for install and offline support to work.

## Updating the app

When you change any file, bump `VERSION` in `sw.js` (for example `rider-toolkit-v2`), so installed copies refresh their offline cache.

## Adding a tool

Each tool is one entry in the `TOOLS` object in `app.js` with `title`, `desc`, `group` (`mtb` or `scoot`), `icon`, `defaults`, `fields(state)` and `compute(state)`. The home screen lists it automatically.

## About the numbers

All results are starting-point estimates built from common rules of thumb, not manufacturer data. The app says so on every screen. Riders should always stay within the limits printed on their tires, rims, fork and shock.
