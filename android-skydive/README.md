# Project SKYDIVE — Native Android AI Agent

Native Kotlin + Jetpack Compose Android application targeting low-memory **ARMv7 (32-bit)** hardware such as the **Mobicel F51**, built with reproducible cloud APK builds via GitHub Actions.

## Architecture & Principles

- **Zero WebView shell**: Pure native Android UI rendered with Jetpack Compose and Material 3 dark OLED tokens.
- **ARMv7 / 32-bit compatible**: ABI filters default to `armeabi-v7a` (with `arm64-v8a` and `x86_64` selectable for emulators). No 64-bit-only native dependencies.
- **Pluggable AI provider**: `AiProvider` isolates reasoning/planning from device actions. Configure Puter user-authenticated flows via backend/OAuth — **never embed private API keys in the APK**.
- **SKYDIVE Guard**: Local permission-aware policy layer validates every model-proposed structured action against strict schemas. Destructive operations (`app_uninstall`, `file_delete`, `send_message`, `purchase`, `security_change`) always require explicit user confirmation.
- **Honest Android boundaries**: Protected screens, banking apps, permission dialogs, and secure surfaces cannot be automated. Shizuku / OmniShizuku is **not** root access.

## Required Permissions & Disclosures

| Permission | Purpose | When Requested |
| :--- | :--- | :--- |
| `INTERNET` | AI provider requests & cloud tasks | Install time |
| `RECORD_AUDIO` | Voice commands & push-to-talk (with microphone indicator) | Runtime, only when voice is enabled |
| `POST_NOTIFICATIONS` | Task progress & approval alerts (Android 13+) | Runtime on Android 13+ |
| `FOREGROUND_SERVICE` | Active user-initiated multi-step task continuity | Manifest (only when justified) |
| Accessibility Service (`BIND_ACCESSIBILITY_SERVICE`) | Read accessible UI nodes & perform user-authorized taps/scrolls | User manually enables in Android Settings |
| MediaProjection | User-approved screen capture & analysis | Per-session OS consent dialog |

## Building the APK via GitHub Actions

This repository includes `.github/workflows/build-apk.yml`.
1. Push the contents of `android-skydive/` to your GitHub repository root.
2. GitHub Actions automatically runs `./gradlew :app:testDebugUnitTest :app:assembleDebug` on JDK 17.
3. Download the `skydive-debug-apk` artifact from the workflow run summary.
4. Sideload `app-debug.apk` on the Mobicel F51 (`adb install -r app-debug.apk` or device file manager with unknown-sources allowed for your file manager).

## Honest Implementation Status

- **Compile-tested / ready for CI**: Gradle structure, Jetpack Compose OLED hybrid theme, runtime ABI/SDK/RAM diagnostics, `AiProvider` abstraction, `TaskEngine` state machine, `SkydiveGuard` policy engine + unit tests, `SkydiveAccessibilityService` scaffold.
- **Not yet physical-device-tested**: Wake-word hotword model tuning, Puter live OAuth token flow, OmniShizuku binder calls, MediaProjection frame pipeline on Mobicel F51.
- **Build environment note**: Generated from a Node/Linux web container without Android SDK/JDK/Gradle installed locally; APK compilation must run in GitHub Actions or Android Studio.
