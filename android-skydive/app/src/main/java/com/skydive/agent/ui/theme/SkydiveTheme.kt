package com.skydive.agent.ui.theme

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color

val SkydiveObsidian = Color(0xFF06080B)
val SkydiveSurface = Color(0xFF0D1117)
val SkydiveHairline = Color(0xFF1E2633)
val SkydiveInk = Color(0xFFEDF1F5)
val SkydiveMuted = Color(0xFF98A3B3)
val SkydiveAccent = Color(0xFF38BDF8)
val SkydiveWarn = Color(0xFFFBBF24)
val SkydiveDanger = Color(0xFFF87171)

private val SkydiveDarkScheme = darkColorScheme(
    primary = SkydiveAccent,
    background = SkydiveObsidian,
    surface = SkydiveSurface,
    onPrimary = SkydiveObsidian,
    onBackground = SkydiveInk,
    onSurface = SkydiveInk,
    onSurfaceVariant = SkydiveMuted,
    error = SkydiveDanger,
    outline = SkydiveHairline
)

@Composable
fun SkydiveTheme(content: @Composable () -> Unit) {
    MaterialTheme(
        colorScheme = SkydiveDarkScheme,
        content = content
    )
}
