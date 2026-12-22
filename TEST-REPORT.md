# Testrapport, 2026-12-22

Dator: Windows 11, Node 24.15, installerad Chrome utan synligt fönster, Intel UHD Graphics.

| Kontroll | Resultat |
|---|---|
| TypeScript (`tsc`) | Inga fel |
| Regler, sparning, butik, by, troféer, bilder (`npm test`) | 26 av 26 |
| Webbläsartester (`npm run test:browser`) | 13 av 13 |
| Webbygge och HTML-fil | Klart |
| Beroenden som följer med spelet | 0 kända sårbarheter |
| Alla verktyg | 1 paket med anmärkning, förklaras i SECURITY.md |
| Android-bygge (debug) | Klart |
| APK-signatur (`apksigner`, v2) | Godkänd |
| APK:ns egna spelfiler med Capacitors brygga i Chrome | Startar, sparar och svarar på bakåtknappen |
| **Riktig surfplatta och emulator** | **Inte testat** |

## Det här provas i webbläsaren
- Tangentbord, mus, duckning, paus, återgång, dold flik och ändrad fönsterstorlek
- Två och tre fingrar samtidigt: gå, kasta och ducka
- Tre rundor i rad med belöningar och nästa nivå
- Alla tio power-ups, stillastående klocka i paus och nollställning mellan rundor
- Köp, inget dubbelköp, för lite flingor och att allt finns kvar efter omladdning
- Byn: dra ut, flytta, ingen överlappning, uppgradera, lägga undan och spara
- Ljudinställningar, föräldrafråga, begränsningar, export, trasig import och återställning
- Telefon 915 × 412, surfplatta 4:3, 16:10 och extra bred skärm
- Den färdiga filen utan nätverk

Hela rundor har också spelats automatiskt i Easy, Hard och Kids Mode. Skärmbilder av alla världar och menyer har granskats.

## Mätningar
| | Värde |
|---|---|
| Bildfrekvens, dator | 60 bilder/s |
| Bildfrekvens, processorn bromsad 4 gånger | cirka 60 bilder/s, långsammaste 5 % av bilderna minst 29 ms |
| Högsta ljudnivå med allt på max | 0,42 av 1,0 |
| Tio rundor i rad | Samma antal bilder och objekt, minnet växer inte |

En bromsad dator är inte samma sak som en riktig telefon. Prestandan på Android behöver provas på enhet.

## Inte testat
- Helskärm, ikon och start utan internet på en riktig enhet
- Vibration, kamerahål och bakåtknapp på riktig enhet
- Safari, Firefox och iPhone
- Hur ljudet upplevs. Nivåerna är mätta men ingen har lyssnat.
- Provspel med barn
