# TAM Real Estate Website

A responsive React real-estate front end using a bright yellow and cream theme.

## Run locally
1. Extract the ZIP and open the `TAM-Real-Estate-React` folder in VS Code.
2. Run `npm install`.
3. Run `npm run dev`.
4. Open the local URL shown by Vite.

## Features
- Home, Buy, Sell, Properties, About and Contact navigation
- Buy and Sell property listings (no rental listings)
- House, Apartment, Farm House, Land and Villa categories
- Featured properties and changing hero background images
- Property detail pages with multi-image gallery and lightbox
- WhatsApp-style local demo chat widget (not connected to a live support agent)
- Interactive OpenStreetMap centred on Chennai; users can pan and zoom
- Responsive layout and yellow/cream styling with bold dark text
- Footer credit linking to Triland Studios (`https://trilandstudios.in/`)

## Data
Edit `src/data/properties.json` to update sample listings. Property prices, contact details and listings are demonstration data. Property photos load from Unsplash.

## Notes
- The chat widget is a front-end demonstration. Messages are not delivered to a real agent or stored on a server.
- The map is an embedded OpenStreetMap and needs an internet connection.
- Contact form was removed and replaced with the movable Chennai map.
