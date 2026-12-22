# Så är spelet uppbyggt

Phaser 4, TypeScript och Vite. Android-appen är samma spel i ett Capacitor-skal.

| Mapp | Innehåll |
|---|---|
| `src/config` | Siffror och listor: svårighet, världar, varor, power-ups, troféer. **Börja här om du vill ändra spelet.** |
| `src/systems/Round.ts` | Reglerna för en runda, helt utan grafik. Har egen klocka, så paus stoppar allt. |
| `src/managers` | `Progress` (enda platsen som ändrar flingor, stjärnor, köp och byn), `Services` |
| `src/storage` | Sparning: version, migrering, kontroll, reservkopia, export |
| `src/scenes` | En fil per skärm. `BaseScene` har gemensamma knappar, fönster och notiser. |
| `src/characters` | `Rig` (figurer med rörliga delar) och `Pet` |
| `src/components` | Knappar, effekter, resultatrad, pekkontroller |
| `src/audio` | Alla ljud och all musik skapas i koden |
| `src/assets` | Ritningar (`art`, SVG), färdiga bilder (`pictures`, görs med `npm run art`), typsnitt, plats för egna röster |
| `tools` | Ritar bilder och ikoner, kör webbläsartester |
| `tests` | Tester av regler (`*.test.ts`) och i webbläsare (`e2e/`) |

## Skärm och prestanda
(0,0) är alltid mitten av skärmen. Minst 1280 × 720 enheter syns alltid. Bredare eller högre skärmar visar mer bakgrund, så inget dras ut.
Snöbollar och partiklar återanvänds. Bara den aktuella världens stora bakgrunder ligger i minnet. Går spelet långsamt minskas effekterna automatiskt.
Menyn öppnas när dess egna bilder är klara. Resten förbereds i bakgrunden.

## Sparning
Två kopior sparas: den senaste och den förra. Är den senaste skadad används den förra. Allt som läses kontrolleras och okända eller orimliga värden tas bort. Sparningar från *Elf Snowball Fight* flyttas över automatiskt i samma webbläsare och adress.
Ändras formatet: höj `SAVE_VERSION` i `schema.ts` och lägg till ett steg i `readSave`.

## Lägga till en ny hatt
1. Rita `hat_namn` i `tools/figures.mjs` och kör `npm run art`.
2. Lägg till raden i `HATS` i `src/config/items.ts`.
3. Kör `npm test`. Testet säger till om en bild saknas.
