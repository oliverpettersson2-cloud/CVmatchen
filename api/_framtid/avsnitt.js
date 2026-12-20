// ============================================================
// "Framtidsfokus" — korta avsnitt om AI och arbetsmarknaden
// ------------------------------------------------------------
// Ett avsnitt per objekt. Bara de med publicerad: true syns på
// cvmatchen.com/framtid. Utkast går att se på
// cvmatchen.com/framtid?utkast=1 (inte indexerat av Google).
//
// video:  YouTube-id, t.ex. 'dQw4w9WgXcQ', eller en egen fil som
//         '/videos/framtid/1.mp4'. Visas överst i avsnittet och
//         laddas först när besökaren trycker (inga kakor innan).
// staende: true om videon är stående (9:16), som i mobilen.
// bild:   (valfritt) egen stillbild till videon, '/videos/framtid/1.jpg'.
// ljud:   (valfritt) ljudfil, '/videos/framtid/1.mp3', för den som bara vill lyssna.
// minuter: hur långt avsnittet är, t.ex. 2.
// datorrost: true om rösten i videon är en datorröst (då står det under videon).
// text:   avsnittet i text (och manus till videon). Stycken skiljs
//         med tom rad. "## " = mellanrubrik, "- " = punktlista, **fet**.
// kallor: var siffrorna kommer ifrån.
//
// Byt namn på hela serien genom att ändra NAMN här.
// ============================================================

export const NAMN = 'Framtidsfokus';
export const UNDERRAD = 'Korta avsnitt om AI, arbetsmarknaden och jobben som kommer.';

export const AVSNITT = [
  {
    slug: 'tar-ai-mitt-jobb',
    nr: 1,
    titel: 'Tar AI mitt jobb?',
    ingress: 'Ingen vet säkert. Men vi vet en del, och det finns saker du kan göra redan nu.',
    datum: '2026-12-19',
    publicerad: true,
    // Första versionen: bildspel med datorröst. Byts mot Olivers egen video när den är klar.
    video: '/videos/framtid/avsnitt-1.mp4',
    staende: true,
    bild: '/videos/framtid/avsnitt-1.jpg',
    ljud: '',
    datorrost: true,
    minuter: 1.5,
    text: `Tar AI mitt jobb? Det är en av de vanligaste frågorna just nu. Det ärliga svaret är att ingen vet säkert. Men vi vet en del.

## Jobb förändras oftare än de försvinner

Ett jobb består av många olika uppgifter. AI är bra på vissa av dem, till exempel att sammanfatta text, sortera information och skriva ett första utkast. AI är sämre på annat, som att möta människor, ta ansvar och lösa problem på plats.

Därför är det vanligare att ett jobb ändras än att hela jobbet försvinner. Några uppgifter tas över. Andra blir viktigare.

## Vad säger siffrorna?

World Economic Forum frågade över tusen stora arbetsgivare i världen. De räknar med att 92 miljoner jobb försvinner till år 2030. Samtidigt räknar de med 170 miljoner nya jobb. Det blir alltså fler jobb, inte färre. Men det är inte samma jobb.

Arbetsgivarna tror också att ungefär fyra av tio saker vi kan i dag behöver förnyas. Det är en prognos och ingen sanning. Men riktningen är tydlig: det viktiga är att kunna lära sig nytt.

## Tre saker du kan göra

- **Testa ett AI-verktyg själv.** Då ser du vad det klarar och vad det inte klarar.
- **Lyft fram det som är svårt att ersätta** i ditt CV: att du samarbetar, tar ansvar och möter kunder eller brukare.
- **Lär dig en ny sak i taget.** En kort kurs räcker långt.`,
    kallor: [
      { namn: 'World Economic Forum: Future of Jobs Report 2025', url: 'https://www.weforum.org/publications/the-future-of-jobs-report-2025/' }
    ]
  },
  {
    slug: 'ai-nar-du-soker-jobb',
    nr: 2,
    titel: 'Så använder du AI när du söker jobb',
    ingress: 'Tre saker som funkar, och en fälla du ska akta dig för.',
    datum: '2026-12-19',
    publicerad: true,
    // Första versionen: bildspel med datorröst. Byts mot Olivers egen video när den är klar.
    video: '/videos/framtid/avsnitt-2.mp4',
    staende: true,
    bild: '/videos/framtid/avsnitt-2.jpg',
    ljud: '',
    datorrost: true,
    minuter: 1,
    text: `AI kan spara tid när du söker jobb. Men det kan också ställa till det, om du använder det fel. Här är tre saker som funkar och en fälla.

## 1. Förstå annonsen

Klistra in annonsen och fråga: Vad är viktigast för arbetsgivaren här? Då får du en kort lista på vad de letar efter. Det är lättare att skriva en ansökan när du vet det.

## 2. Få ett första utkast

Det är svårt att börja på ett tomt papper. Be AI om ett utkast till personligt brev, utifrån ditt CV och annonsen. Men se det som en start. Skriv om det med dina egna ord, så att det låter som du.

## 3. Träna inför intervjun

Be AI ställa vanliga intervjufrågor till dig, en i taget. Svara högt. Det känns ovant först, men du blir tryggare för varje gång.

## Fällan: AI kan hitta på

AI kan lägga till saker som inte stämmer. En kurs du aldrig har gått. Ett år för mycket på ett jobb. Läs därför allt innan du skickar. Du ska kunna stå för varje rad på en intervju.

Tänk också på vad du klistrar in. Skriv aldrig ditt personnummer i ett AI-verktyg, och inget annat som du inte vill dela.

## Kom ihåg

AI är ett verktyg. Det är du som söker jobbet, och det är din röst som ska höras.`,
    kallor: []
  },
  {
    slug: 'jobben-i-skane-december-2026',
    nr: 3,
    titel: 'Jobben i Skåne just nu',
    ingress: 'Var finns annonserna, och i vilka yrken? Vi har räknat i Platsbanken.',
    datum: '2026-12-19',
    publicerad: true,
    // Första versionen: bildspel med datorröst, stående som de andra. Byts mot Olivers egen video när den är klar.
    video: '/videos/framtid/avsnitt-3.mp4',
    staende: true,
    bild: '/videos/framtid/avsnitt-3.jpg',
    ljud: '',
    datorrost: true,
    minuter: 1.5,
    text: `Hur ser det ut med jobb i Skåne just nu? Vi har räknat annonserna i Platsbanken den 19 december 2026.

## Så många annonser finns det

Den dagen fanns det ungefär 4 600 annonser i Skåne. I hela Sverige fanns det drygt 43 000. En annons kan gälla flera tjänster, så jobben är fler än annonserna.

## Här finns flest annonser

- **Hälso- och sjukvård:** ungefär 800 annonser
- **Försäljning, inköp och marknadsföring:** ungefär 470
- **Yrken med social inriktning**, till exempel personlig assistent: ungefär 440
- **Skola och förskola:** ungefär 440

De vanligaste yrkena i annonserna var personlig assistent, sjuksköterska och företagssäljare.

## Var finns jobben?

Flest annonser fanns i Malmö, ungefär 1 500. Sedan kom Lund med ungefär 750 och Helsingborg med ungefär 600. I Landskrona fanns ungefär 150.

Titta därför gärna utanför din egen kommun. Med tåg eller buss når du många fler jobb.

## Tänk på det här

Alla jobb finns inte i Platsbanken. Många tillsätts genom kontakter, eller genom att någon hör av sig direkt till arbetsgivaren. Använd annonserna, men berätta också för folk du känner att du söker jobb.`,
    kallor: [
      { namn: 'Arbetsförmedlingens Platsbanken via JobTech, hämtat 19 december 2026', url: 'https://arbetsformedlingen.se/platsbanken' }
    ]
  }
];
