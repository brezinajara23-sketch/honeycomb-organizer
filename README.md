# Honeycomb Organizer

A browser-based designer for stackable 3D-printable organizers. Configure a grid with custom perforations and pull-out trays, then export individual parts, a ZIP, an assembled STL, or OpenSCAD. The Export menu supports STL and color 3MF, including individual models in a ZIP.

[Open the live configurator](https://vostinovy-organizer.pipedchinchilla2.chatgpt.site/)

## Features

- Live 3D preview with eight perforation patterns.
- Shared and per-cell settings for grids up to 4 × 4.
- Simple and advanced controls in Czech and English.
- Separate module, tray and stacking pin models for printing.

## Run locally

Requires Node.js 24 and Python 3.

```sh
npm install
npm run setup
python3 -m http.server 8000 --directory dist
```

Open [localhost:8000](http://localhost:8000). The assembled STL represents trays and pins in their installed positions. Use the individual part exports or ZIP to print the parts separately.

## Test

Run `npm test` with Node.js 24. Tests cover grid edits, tray clearance, preview geometry, assembled STL dimensions and positioning, and English labels. GitHub Actions runs the same tests on pushes and pull requests.

## License

The project's original code is [MIT licensed](LICENSE). Third-party software retains its own licenses, with details in [third-party notices](dist/vendor/licenses.txt).
