# Säkerhet och integritet

Inga annonser, konton, köp, chattar, spårning, statistik eller molntjänster. Spelet samlar inte in något. Framstegen finns bara på enheten.

## Webbversionen
- Webbsidan ligger på GitHub Pages. Spelet skickar inget, men GitHub ser besökarens IP-adress, som alla webbplatser gör.
- Alla bilder, ljud, typsnitt och all kod ligger i spelet. Ett test startar den färdiga filen utan nätverk och kontrollerar att den inte ber om något.
- En Content-Security-Policy tillåter inga andra webbplatser.
- Importerade sparfiler läses som data, kontrolleras fält för fält och körs aldrig som kod.
- Nollställning kräver föräldrafrågan och en extra bekräftelse. Föräldrafrågan är en barnspärr, inte ett lösenord.

## Android
| Inställning | Val |
|---|---|
| Rättigheter | Endast `VIBRATE`. `INTERNET` och `ACCESS_NETWORK_STATE` tas bort uttryckligen |
| Okrypterad trafik | Avstängd |
| Molnkopiering | Avstängd (`allowBackup=false` och regler för Android 12+) |
| Exporterade delar | Endast startskärmen |
| FileProvider, Google Services | Borttagna |
| Felsökning av webbvyn | Avstängd |

Den färdiga APK:n är granskad 2026-12-22. Den har `VIBRATE` och en intern AndroidX-rättighet, `DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION`, som bara gäller appen själv. AndroidX lägger också till en mottagare (`ProfileInstallReceiver`) för Androids egna prestandaverktyg.

APK:n är en debug-version. Den är signerad med datorns debugnyckel och kan felsökas via USB om USB-felsökning är på.

## Beroenden, 2026-12-22
- **Det som följer med i spelet** (`npm audit --omit=dev`): **0 kända sårbarheter**.
- **Alla verktyg** (`npm audit`): **5 rader med hög allvarlighetsgrad, som alla gäller samma paket**: `plist` äldre än 5.0.1 ([GHSA-rwwr-mcmf-whxp](https://github.com/advisories/GHSA-rwwr-mcmf-whxp)), via `@capacitor/cli`.

`plist` läser Apples inställningsfiler. En skadlig sådan fil kan få verktyget att krascha. Paketet används bara på utvecklarens dator, följer inte med i spelet, och projektet har ingen iOS-del. Risken bedöms som låg. `npm audit fix --force` har **inte** körts, eftersom den skulle installera en mycket gammal Capacitor-version. Uppdatera `@capacitor/cli` när en rättad version finns.

## Hemligheter
Inga lösenord, nycklar eller signeringsnycklar finns i projektet. `.gitignore` stoppar nycklar, lösenordsfiler, `local.properties` och `node_modules`.

## CodeQL
GitHub söker efter säkerhetsfel i JavaScript/TypeScript, Java och GitHub Actions vid varje pull request, vid varje ändring av `main` och en gång i veckan (`.github/workflows/codeql.yml`).

Java-delen bygger Android-appen på riktigt. Capacitors Android-projekt ligger i npm-paket, så utan `npm ci` hittar Gradle dem inte, och då kan CodeQL bara gissa vad koden anropar. Kontrollen stoppar om CodeQL förstår mindre än 85 % av Java-koden.
