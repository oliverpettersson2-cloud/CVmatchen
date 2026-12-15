// ============================================================
// "Lär dig" — inläggen
// ------------------------------------------------------------
// Ett inlägg per objekt. Bara de med publicerad: true syns på
// cvmatchen.com/lar och i Veckans tips. Utkast går att läsa på
// cvmatchen.com/lar/<slug>?utkast=1 (inte indexerat av Google).
//
// text: stycken skiljs med tom rad. "## " = mellanrubrik,
// "- " = punktlista, **fet**.
// video (valfritt): YouTube-id, t.ex. 'dQw4w9WgXcQ', eller en egen fil
// som '/videos/cv-tips.mp4'. Visas överst i inlägget.
// ============================================================

export const KATEGORIER = {
  cv:        'CV',
  ansokan:   'Söka jobb',
  intervju:  'Intervju',
  vardag:    'Vardagen som jobbsökare'
};

export const INLAGG = [
  {
    slug: 'anpassa-cv-till-annonsen',
    titel: 'Anpassa CV:t till annonsen – det viktigaste du kan göra',
    kategori: 'cv',
    ingress: 'Samma CV till alla jobb sorteras ofta bort direkt. Så anpassar du det på några minuter.',
    datum: '2026-12-14',
    publicerad: false,
    text: `Många skickar samma CV till alla jobb. Det är förståeligt, men det kostar. Den som läser ansökningarna har ofta många att gå igenom och letar efter det annonsen ber om.

## Gör så här

- Läs annonsen och stryk under de tre till fem saker de vill ha mest.
- Använd **samma ord** som annonsen i din profiltext, om det stämmer för dig.
- Flytta upp de erfarenheter som passar bäst.
- Ta bort det som inte hjälper just den här ansökan.

## Ljug aldrig

Anpassa betyder att visa det du redan kan på rätt sätt. Skriv aldrig något du inte kan stå för på en intervju.

Med CVmatchen jämför du ditt CV med annonsen och ser vad som saknas.`
  },
  {
    slug: 'cv-pa-en-sida',
    titel: 'Få plats med ditt CV på en sida',
    kategori: 'cv',
    ingress: 'Ett kort CV är lättare att läsa. Här är vad du kan stryka och vad som måste vara kvar.',
    datum: '2026-12-14',
    publicerad: false,
    text: `Ett CV ska vara lätt att läsa på en minut. En eller två sidor räcker nästan alltid.

## Det här ska vara med

- Namn, telefon och e-post
- En kort profiltext: vem du är och vad du söker
- Arbetslivserfarenhet, den senaste först
- Utbildning och kurser som passar jobbet
- Språk och körkort, om det är viktigt för jobbet

## Det här kan du ofta stryka

- Personnummer, om annonsen inte ber om det
- Mycket gamla jobb som inte har med tjänsten att göra
- Långa listor med egenskaper utan exempel

Skriv hellre en mening med ett konkret exempel än fem ord om dig själv.

## Bild eller inte?

En bild gör ditt CV mer personligt. Men du väljer själv. Känns det bättre utan bild, så skicka utan.

Testa gärna båda och se vad som ger flest svar.`
  },
  {
    slug: 'vanliga-intervjufragor',
    titel: 'Tre frågor som nästan alltid kommer på intervjun',
    kategori: 'intervju',
    ingress: 'Förbered svar på de här tre frågorna, så står du stadigt på de flesta intervjuer.',
    datum: '2026-12-14',
    publicerad: false,
    text: `Varje intervju är olika, men några frågor kommer nästan alltid. Förbered dem, så blir du lugnare.

## 1. Berätta om dig själv

Svara kort: vad du har gjort, vad du är bra på och varför du söker just det här jobbet. Ungefär en minut räcker.

## 2. Varför vill du jobba här?

Läs på om arbetsplatsen innan. Nämn något konkret som du gillar, till exempel vad de gör eller hur de arbetar.

## 3. Berätta om en gång när något var svårt

Ge ett verkligt exempel. Berätta vad som hände, vad du gjorde och hur det gick. Det visar hur du tänker.

Öva gärna högt. I CVmatchen kan du träna på intervjufrågor och få återkoppling.`
  },
  {
    slug: 'folj-upp-din-ansokan',
    titel: 'Följ upp din ansökan – så gör du',
    kategori: 'ansokan',
    ingress: 'Ett kort mejl en vecka efter ansökan kan göra att du blir ihågkommen.',
    datum: '2026-12-14',
    publicerad: false,
    text: `Många hör aldrig av sig efter att de har sökt ett jobb. Ett kort mejl kan göra att du sticker ut.

## När?

Ungefär en vecka efter sista ansökningsdag, eller en vecka efter att du sökte om det inte finns något sista datum.

## Vad skriver jag?

Håll det kort och vänligt:

- Säg vilket jobb du sökte och när.
- Skriv att du fortfarande är intresserad.
- Fråga när de räknar med att höra av sig.

## Får du inget svar?

Det är vanligt och betyder inte alltid nej. Sök vidare och följ upp nästa ansökan också.

Spara jobben du söker i CVmatchen, så har du koll på vad du har sökt och när.`
  }
];
