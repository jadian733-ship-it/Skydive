package com.skydive.agent.device

import android.app.ActivityManager
import android.content.Context
import android.os.Build
import android.os.Environment
import android.os.StatFs
import android.provider.Settings

/**
 * Detects actual runtime Android version, ABI, SDK level, memory, and storage
 * without assuming any specific OS version or 64-bit userspace.
 */
object DeviceDiagnostics {
    data class Profile(
        val manufacturer: String,
        val model: String,
        val androidRelease: String,
        val sdkInt: Int,
        val primaryAbi: String,
        val supportedAbis: List<String>,
        val isArmV7Only: Boolean,
        val totalRamMb: Long,
        val availableRamMb: Long,
        val isLowRamDevice: Boolean,
        val availableStorageMb: Long,
        val accessibilityEnabled: Boolean
    )

    fun inspect(context: Context): Profile {
        val am = context.getSystemService(Context.ACTIVITY_SERVICE) as? ActivityManager
        val memInfo = ActivityManager.MemoryInfo()
        am?.getMemoryInfo(memInfo)

        val stat = StatFs(Environment.getDataDirectory().path)
        val availableBytes = stat.availableBlocksLong * stat.blockSizeLong

        val abis = Build.SUPPORTED_ABIS?.toList().orEmpty()
        val primaryAbi = abis.firstOrNull() ?: "unknown"
        val isArmV7Only = abis.isNotEmpty() && abis.none { it.contains("64") }

        val enabledServices = Settings.Secure.getString(
            context.contentResolver,
            Settings.Secure.ENABLED_ACCESSIBILITY_SERVICES
        ).orEmpty()

        return Profile(
            manufacturer = Build.MANUFACTURER.orEmpty(),
            model = Build.MODEL.orEmpty(),
            androidRelease = Build.VERSION.RELEASE.orEmpty(),
            sdkInt = Build.VERSION.SDK_INT,
            primaryAbi = primaryAbi,
            supportedAbis = abis,
            isArmV7Only = isArmV7Only,
            totalRamMb = memInfo.totalMem / (1024L * 1024L),
            availableRamMb = memInfo.availMem / (1024L * 1024L),
            isLowRamDevice = am?.isLowRamDevice ?: false,
            availableStorageMb = availableBytes / (1024L * 1024L),
            accessibilityEnabled = enabledServices.contains(context.packageName)
        )
    }
}
