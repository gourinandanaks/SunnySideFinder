# SunnySide Finder

A web app that helps you choose the cooler, shaded side of your journey using the current sun position and your route direction.

## Demo (GitHub Pages)
After pushing to main, your site will be available at:

- https://gourinandanaks02.github.io/SunnySideFinder/

## Features
- Live sun position via SunCalc
- Route direction vs sun azimuth to recommend LEFT/RIGHT
- Leaflet map with dark tiles, custom bus and pin markers
- Autocomplete search (Nominatim / OpenStreetMap)
- Warm dark UI theme

## Project Structure
```
SunnySideFinder/
├── index.html
├── style.css
├── script.js
└── assets/           # put images/icons here (optional)
```

## Local Usage
- Open `index.html` with a local server (for best geolocation support).
  - VS Code → Live Server
  - Or `npx http-server -p 5500` then open http://localhost:5500

## Deploy: GitHub Pages (via Actions)
1. Create repo: https://github.com/gourinandanaks02/SunnySideFinder
2. From the project folder (PowerShell):
```
git init
git add .
git commit -m "Initial commit"
git branch -M main
git remote add origin https://github.com/gourinandanaks02/SunnySideFinder.git
git push -u origin main
```
3. Actions will run the workflow in `.github/workflows/deploy.yml` and publish to Pages.
4. URL: https://gourinandanaks02.github.io/SunnySideFinder/

## Tech Stack
- HTML, CSS, JavaScript
- Leaflet + Carto Dark Matter tiles
- SunCalc for sun position
- Nominatim (OpenStreetMap) for search and reverse geocode

## Notes / Privacy
- Geolocation is optional and requested by the browser. If allowed, coordinates are used to pre-fill your start location.
- No personal data is stored by the app.

## License
MIT
