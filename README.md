# AniMo

AniMo is a website for estimating rice yield trends using an ARIMAX time-series model.

## Features

- Input for rainfall, temperature, farm area, and planting/cropping season
- Historical rice yield data and trends
- ARIMAX-based rice yield estimation
- Graphs/charts to make trends easier to see
- Display of the estimated yield
- Accuracy results such as MAE, RMSE, and MAPE
- Simple dashboard/interface so it is user-friendly

## Mockup

An AI-generated mockup of the website showing the possible output and overall look of the system.

![AniMo mockup](context/screenshots/reference.jpeg)

> **Note:** The mockup is only a visual guide, not the actual final website.

## Getting Started

Install dependencies:

```bash
npm install
```

## Scripts

| Command         | Description                                  |
| --------------- | -------------------------------------------- |
| `npm run dev`   | Start the development server                 |
| `npm run lint`  | Run ESLint                                   |
| `npm run build` | Create a production build                    |
| `npm start`     | Start the production server (after building) |

The development server runs at [http://localhost:3000](http://localhost:3000).

## Image Credits

- Philippines outline on the home page map (`src/lib/geo/philippines.ts`): [Natural Earth](https://www.naturalearthdata.com/) 1:50m admin-0 countries, **public domain**; simplified.
- Home hero photo (`public/images/hero.jpg`): "[Banaue-terrace.JPG](https://commons.wikimedia.org/wiki/File:Banaue-terrace.JPG)", Banaue Rice Terraces, Ifugao, Philippines, by Roundtheworld (Wikivoyage), via Wikimedia Commons. Released into the **public domain**; resized for the web.
- Study location photos (`public/images/locations/`), all by Andrew Martin, via Wikimedia Commons, licensed under [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/); cropped and resized for the web:
  - `rice-field-1.jpg`: "[Rice Fields Of Malolos, Bulacan, Philippines](https://commons.wikimedia.org/wiki/File:Rice_Fields_Of_Malolos,_Bulacan,_Philippines_-_panoramio.jpg)"
  - `rice-field-2.jpg`: "[Rice Field Irrigation, Bulacan, Philippines](https://commons.wikimedia.org/wiki/File:Rice_Field_Irrigation,_Bulacan,_Philippines_-_panoramio.jpg)"
  - `rice-field-3.jpg`: "[Blown Rice Field, Bulacan, Philippines](https://commons.wikimedia.org/wiki/File:Blown_Rice_Field,_Bulacan,_Philippines_-_panoramio.jpg)"
