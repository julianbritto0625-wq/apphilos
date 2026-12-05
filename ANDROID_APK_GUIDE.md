# Generar APK en Android Studio (Expo SDK 57)

## Estado actual del proyecto
- Ya se genero la carpeta nativa Android: `android/`
- Ya quedo configurado `android.package` en `app.json`: `com.anonymous.apphilos`
- Ya tienes scripts utiles en `package.json`:
  - `npm run android:apk:debug`
  - `npm run android:apk:release`

## 1) Instalar requisitos en Windows
1. Instala Android Studio (incluye Android SDK).
2. Instala JDK 17 (recomendado para RN/Expo actual).
3. Configura variables de entorno:
   - `JAVA_HOME` = ruta del JDK (ejemplo: `C:\Program Files\Java\jdk-17`)
   - Agrega `%JAVA_HOME%\bin` al `Path`
   - `ANDROID_HOME` = `C:\Users\<tu_usuario>\AppData\Local\Android\Sdk`
   - Agrega al `Path`:
     - `%ANDROID_HOME%\platform-tools`
     - `%ANDROID_HOME%\cmdline-tools\latest\bin`

## 2) Abrir en Android Studio
1. Abre Android Studio.
2. Click en **Open**.
3. Selecciona la carpeta `android` dentro de este proyecto.
4. Espera Sync de Gradle.

## 3) Generar APK rapido (debug)
- Desde terminal del proyecto:

```powershell
npm run android:apk:debug
```

APK resultante:
- `android/app/build/outputs/apk/debug/app-debug.apk`

Importante:
- Ese APK de debug necesita Metro corriendo.
- Si lo abres sin `expo start` o sin `adb reverse tcp:8081 tcp:8081`, veras el error `Unable to load script`.
- Para instalar en un celular como app independiente, usa el APK release.

## 4) Generar APK release
### Opcion A: desde Android Studio (recomendada)
1. Menu: **Build > Generate Signed Bundle / APK**.
2. Elige **APK**.
3. Crea o selecciona keystore.
4. Selecciona variante `release`.
5. Finaliza wizard.

### Opcion B: por terminal (ya configurada)
```powershell
npm run android:apk:release
```

APK resultante:
- `android/app/build/outputs/apk/release/app-release.apk`

## 5) Si falla build por Java
Error comun ya detectado en este equipo:
- `JAVA_HOME is not set`

Solucion:
1. Configura `JAVA_HOME` al JDK 17.
2. Cierra y vuelve a abrir terminal/Android Studio.
3. Verifica:

```powershell
java -version
$env:JAVA_HOME
```

## 6) Recomendaciones antes de publicar
1. Cambia el package de `com.anonymous.apphilos` a uno propio, por ejemplo `com.tumarca.apphilos` en `app.json`.
2. Incrementa `versionCode`/`versionName` para nuevas versiones.
3. Usa keystore propia y guardala en lugar seguro.
4. Prueba en dispositivo fisico antes de distribuir.
