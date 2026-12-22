# Bygga Android-appen

**Läge 2026-12-22:** en debug-APK är byggd, `Downloads\Santas-Snowball-Adventure.apk`. Signatur och rättigheter är kontrollerade. **Den är inte testad på en riktig surfplatta.**

SHA-256: `8f6ee8a3f74bc20101ac15fd211ff6d46889516e7cf1f47274cd719578eafb7a`

Installerat, utan Android Studio och emulator, i `%USERPROFILE%\Android\Sdk`: kommandoradsverktyg, Platform 37.0, Build-Tools 37.0.0 och Platform-Tools 37.0.3. Användarvariabeln `ANDROID_HOME` pekar dit. Java 23 och Gradle 9.8.2 används.

## Bygga igen
Kör i PowerShell i spelets mapp:
```powershell
npm run android
cd android
$env:JAVA_HOME = 'C:\Program Files\Java\jdk-23'
.\gradlew assembleDebug
```
APK-filen hamnar i `android/app/build/outputs/apk/debug/app-debug.apk`.

## Installera på telefon eller surfplatta (Android 8 eller nyare)
**Med kabel:** slå på *USB-felsökning* under utvecklaralternativen, anslut kabeln, godkänn datorn på enheten och kör `& "$env:ANDROID_HOME\platform-tools\adb.exe" install -r app-debug.apk` i mappen med APK-filen. Stäng av USB-felsökning efteråt.

**Med fil:** kopiera APK-filen till enheten och öppna den. Android frågar om filappen får installera appar. Tillåt det bara för den appen och stäng av det igen efteråt.

## Kontrollera på riktig enhet
- Startar i liggande läge och helskärm, och inget ligger under kamerahålet
- **Startar i flygplansläge.** Appen saknar rättigheten INTERNET. Capacitor hämtar spelet inifrån appen, så det ska fungera, men det är inte provat på enhet.
- Gå och kasta samtidigt med två fingrar
- Hemknappen pausar spelet, och det väntar på *Resume* när du kommer tillbaka
- Bakåtknappen pausar i en runda och lämnar appen från menyn
- Framstegen finns kvar efter omstart

Skulle skärmen bli tom: ta bort `tools:node="remove"` på raden INTERNET i `AndroidManifest.xml`, bygg om och meddela felet.

## Uppdatera appen senare
1. Höj `versionCode` med 1 och ändra `versionName` i `android/app/build.gradle`.
2. Kör `npm run android` och bygg igen.
3. Installera ovanpå den gamla. Framstegen finns kvar om appen är signerad med samma nyckel. Spara gärna en kopia i spelet först.

En debug-APK signeras med en nyckel som hör till datorn. Byter du dator måste appen avinstalleras först, och då försvinner framstegen.

## Egen signering (valfritt)
Ingen nyckel har skapats. Google Play behövs inte. Vill du ha en egen nyckel:

1. Skapa den själv, gärna utanför projektmappen: med `keytool` som följer med Java.
2. Skapa `android/keystore.properties`:
   ```
   storeFile=C:/sökväg/till/min-nyckel.jks
   storePassword=...
   keyAlias=...
   keyPassword=...
   ```
3. Kör `.\gradlew assembleRelease` i `android`.

Säkerhetskopiera nyckeln och lösenordet privat. Dela dem aldrig. `.gitignore` hindrar att de sparas i Git.
