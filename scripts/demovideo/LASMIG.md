# Demovideon "Så funkar CVmatchen"

Filmen `videos/sa-funkar-cvmatchen.mp4` är en skärminspelning av mobilappen, gjord med skripten här.
Appen körs lokalt ur repot. Svaren från servern är påhittade exempel (personen Sara Lindqvist och tre annonser
finns i `lib.js`), så inget riktigt konto och ingen riktig AI används.

## Så görs filmen om

Kräver Node med Playwright, ffmpeg och Python 3. Kör från den här mappen:

1. `node prep.js template-4` – skapar `cv.html` (CV-sidan till slutbilden).
2. Lägg ett ljudklipp per scen i `ljud/<id>.wav` (22 050 Hz, mono). Scenerna och texten står i `manus.json`.
   Fältet `sek` ska vara klippets längd i sekunder.
3. `node spela.js tagning` – spelar in bildrutorna i `tagning/`.
4. `python3 klipp.py tagning ut.mp4` – klipper ihop bild och röst.

## Rösten

Rösten i första versionen är en datorröst: Piper med den svenska modellen `sv-se-nst-medium`
(tränad av KBLab, Kungliga biblioteket, licens CC0). Byt till en riktig röst genom att spela in
ett klipp per scen och lägga dem i `ljud/` – skripten anpassar bildens längd efter klippen.

## Bra att veta

- Texten "CV-matchen" i `manus.json` (fältet `tal`) är skriven så för att datorrösten ska uttala namnet rätt.
- Ändras appens utseende eller knappar kan `spela.js` behöva justeras (den trycker på knapparna via deras id).
