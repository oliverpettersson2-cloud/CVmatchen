# Demovideon "Så funkar CVmatchen"

Filmen `videos/sa-funkar-cvmatchen.mp4` är en skärminspelning av mobilappen, gjord med skripten här.
Appen körs lokalt ur repot. Svaren från servern är påhittade exempel (personen Sara Lindqvist och tre annonser
finns i `lib.js`), så inget riktigt konto och ingen riktig AI används.

## Så görs filmen om

Kräver Node med Playwright, ffmpeg och Python 3. Kör från den här mappen:

1. `node prep.js template-4` – skapar `cv.html` (CV-sidan till slutbilden).
2. Gör röstklippen: `PIPER=<piper-mappen> ROST=<sv-se-nst-medium.onnx> python3 tal.py`. Det skapar
   `ljud/<id>.wav` för varje scen i `manus.json` och skriver in klippens längd (`sek`).
   Egen röst i stället: lägg egna klipp i `ljud/` (22 050 Hz, mono) och skriv längden i `sek`.
3. `node spela.js tagning` – spelar in bildrutorna i `tagning/`.
4. `python3 klipp.py tagning ut.mp4` – klipper ihop bild och röst.

## Rösten

Rösten i första versionen är en datorröst: Piper med den svenska modellen `sv-se-nst-medium`
(tränad av KBLab, Kungliga biblioteket, licens CC0). Byt till en riktig röst genom att spela in
ett klipp per scen och lägga dem i `ljud/` – skripten anpassar bildens längd efter klippen.

`tal.py` kör röstmodellen direkt i stället för piper-programmet. Då går uttalet att rätta: Piper
betonar annars båda bokstäverna i "CV" lika. Tempo och paus mellan meningar ställs överst i filen
(`TEMPO`, `PAUS`). Första versionen av filmen hade drygt en halv sekunds paus mellan meningarna,
vilket lät hackigt.

## Bra att veta

- Texten "CV-matchen" i `manus.json` (fältet `tal`) är skriven så för att datorrösten ska uttala namnet rätt.
- Inspelningen sätter `cvm_guide_sedd`, annars lägger sig guiden över appen.
- Ändras appens utseende eller knappar kan `spela.js` behöva justeras (den trycker på knapparna via deras id).
