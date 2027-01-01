# AniMo

AniMo is a web platform for estimating rice production using an ARIMA time-series model.

## Features

- Yearly rice production records per location and irrigation status, with CSV and Excel import and export
- ARIMA-based production estimates with 95% intervals, using automatic, manual or saved (p, d, q) orders
- Production outlook and planting recommendation
- Dashboard and interactive charts to make trends easier to see
- Accuracy results (MAE, RMSE and MAPE) with residual diagnostics
- Printable reports, with PDF and CSV downloads
- User guide, glossary and guided tour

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

## AniMo Assistant

The assistant needs the Bedrock variables in `.env.example`. To also let it look up saved data, give it a read-only database login, once per environment:

1. Apply the migrations. They create the `animo_assistant` role, which can't log in yet.
2. Connect to the database as its owner and set a strong password:

   ```sql
   ALTER ROLE animo_assistant LOGIN PASSWORD 'a-long-random-password';
   ```

3. Set `ASSISTANT_DATABASE_URL` to the same host and database as `DATABASE_URL`, with that user and password.
4. Run `npm run check:chat-db` to confirm what the role can and can't read.

Without `ASSISTANT_DATABASE_URL`, the assistant still answers questions about using AniMo and ARIMA.

`npm run check:chat-guardrail` checks the answers against the real model, so it costs a little.

## Image Credits

- Philippines outline on the home page map (`src/lib/geo/philippines.ts`): [Natural Earth](https://www.naturalearthdata.com/) 1:50m admin-0 countries, **public domain**; simplified.
- Home hero photo (`public/images/hero.jpg`): "[Banaue-terrace.JPG](https://commons.wikimedia.org/wiki/File:Banaue-terrace.JPG)", Banaue Rice Terraces, Ifugao, Philippines, by Roundtheworld (Wikivoyage), via Wikimedia Commons. Released into the **public domain**; resized for the web.
- Study location photos (`public/images/locations/`), all by Andrew Martin, via Wikimedia Commons, licensed under [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/); cropped and resized for the web:
  - `rice-field-1.jpg`: "[Rice Fields Of Malolos, Bulacan, Philippines](https://commons.wikimedia.org/wiki/File:Rice_Fields_Of_Malolos,_Bulacan,_Philippines_-_panoramio.jpg)"
  - `rice-field-2.jpg`: "[Rice Field Irrigation, Bulacan, Philippines](https://commons.wikimedia.org/wiki/File:Rice_Field_Irrigation,_Bulacan,_Philippines_-_panoramio.jpg)"
  - `rice-field-3.jpg`: "[Blown Rice Field, Bulacan, Philippines](https://commons.wikimedia.org/wiki/File:Blown_Rice_Field,_Bulacan,_Philippines_-_panoramio.jpg)"
