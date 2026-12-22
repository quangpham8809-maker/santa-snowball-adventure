# Santa's Snowball Adventure

Ett lugnt och färgglatt snöbollsspel för barn 4–8 år. Texten i spelet är på engelska. Allt fungerar utan internet.

| | |
|---|---|
| ![Menyn med Santa och knapparna](docs/menu.jpg) | ![En runda där en snöboll träffar en nisse](docs/round.jpg) |
| ![Kartan med åtta världar](docs/worlds.jpg) | ![Åtta figurer att välja mellan](docs/characters.jpg) |

## Spela direkt
**I webbläsaren:** https://quangpham8809-maker.github.io/santa-snowball-adventure/

**Utan internet:** `npm run build` skapar `Santas-Snowball-Adventure.html`. Hela spelet ligger i den filen. Dubbelklicka för att spela.

| | Dator | Mobil och surfplatta |
|---|---|---|
| Gå | A och D (eller piltangenter) | Tryck i snön till vänster eller höger om figuren |
| Kasta | Klicka | Tryck på figuren |
| Ducka | Mellanslag | Knappen *Duck* nere till höger |
| Paus | Escape | Pausknappen uppe till höger |
| Ljud av/på | M | Högtalarknappen |

**Kids Mode** passar de yngsta: 60 sekunder, inga liv att förlora, större träffyta, dubbla snöflingor och automatisk duckning.

## För föräldrar
*Settings → Grown-ups* öppnas med en multiplikation. Där finns högsta svårighetsgrad, endast Kids Mode, speltid, färre effekter, säkerhetskopia av framsteg och nollställning.
Framstegen sparas på enheten. HTML-filen och Android-appen har var sin sparning. Flytta mellan dem med *Save a copy* och *Load a copy*.

Vill du spela in egna röster ("Bra kastat!")? Se `src/assets/voice/README.txt`.

## Ändra i spelet
Kräver [Node.js](https://nodejs.org) 22.18 eller nyare.

| Kommando | Vad det gör |
|---|---|
| `npm install` | Hämtar verktygen (en gång) |
| `npm run dev` | Startar spelet lokalt medan du ändrar |
| `npm run build` | Bygger `dist/` och HTML-filen |
| `npm test` | Testar regler, sparning, butik och bilder |
| `npm run test:browser` | Spelar spelet i din installerade Chrome |
| `npm run art` | Ritar om alla bilder från `tools/` |
| `npm run android` | Bygger och kopierar spelet till Android-projektet |

## Mer att läsa
[ARCHITECTURE](ARCHITECTURE.md) · [ANDROID-BUILD](ANDROID-BUILD.md) · [SECURITY](SECURITY.md) · [TEST-REPORT](TEST-REPORT.md) · [CHANGELOG](CHANGELOG.md) · [ASSET-LICENSES](ASSET-LICENSES.md) · [ROADMAP](ROADMAP.md) · [PROGRESS](PROGRESS.md)

Det tidigare spelet *Elf Snowball Fight* finns kvar i `old-version/`.
