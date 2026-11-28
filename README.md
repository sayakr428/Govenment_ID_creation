# ID Card Maker – Government of Tripura

Creates employee ID cards (front + back) with the National Emblem and the Government of Tripura logo on every card, and exports them as **PDF, PNG or JPEG**. Runs entirely on your computer and works offline. No data leaves the machine.

## Start
- **Double-click `Start ID Card Maker.bat`**. It runs a small local server (needs Node.js) and opens the app at http://localhost:5180.
- No Node.js? Double-click `index.html`. It works the same way in Chrome or Edge.

## Use
1. **Create / Edit card**: upload a photo (auto-cropped to passport size) and an optional signature, then fill in the details. Dates use Day / Month / Year dropdowns; designation and department offer a dropdown list but accept your own text.
   **Card number**: a searchable dropdown of the series, for example TRP/DA/2026/001 to TRP/DA/2026/150 (the fixed part never changes; only the last 3 digits do). Type "045" to find a number. Numbers already given to someone show the holder's name and can't be reused. If a number isn't in the list, type it and choose **+ Add**. The fixed part and the count (150) are set in Office settings.
2. Pick one of 5 templates: Government Red, Navy & Gold, Tricolour, Emerald Minimal, Landscape Blue. The live preview updates as you type.
3. **Download PDF / PNG / JPEG** straight from the form, or **Save card**.
4. **Saved cards**: search, edit, duplicate or delete a card, or download one as PDF/PNG/JPEG. Tick several cards to make an **A4 print sheet PDF** (with crop marks) or a **ZIP of images**.
5. **Office settings**: office name, issuing authority, return address, card-number fixed part and count, default validity, the authority's signature, and replacement emblem/logo images.

## Output quality
Card size is CR80 (54 × 85.6 mm). Images export at about 500 DPI (1080 × 1712 px per side). The "Card size" PDF has the front on page 1 and the back on page 2, ready for a PVC card printer.

## Data & backup
Cards are stored in this browser (IndexedDB). Use **Export backup (.json)** to keep a copy or move to another PC, and **Import backup** to restore it. Clearing the browser's site data deletes saved cards, so export backups regularly.

## Files
`index.html` (app) · `js/templates.js` + `css/templates.css` (card designs) · `js/app.js` (logic) · `js/logos.js` (embedded logos) · `assets/` (logo PNGs) · `vendor/` (html-to-image, jsPDF, qrcode-generator, JSZip, bundled for offline use)
