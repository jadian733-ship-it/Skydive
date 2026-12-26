package com.skydive.agent.shizuku

import android.content.pm.PackageManager
import rikka.shizuku.Shizuku

/**
 * Official Shizuku API (v13.1.5) bridge — fully compatible with OmniShizuku.
 * Provides ADB-level privileged API state and runtime permission requests.
 * NOTE: Shizuku / OmniShizuku is NOT root access and never bypasses user consent.
 */
object OmniShizukuBridge {
    const val REQUEST_CODE_SHIZUKU = 4107

    enum class Status {
        NOT_RUNNING,
        UNSUPPORTED_VERSION,
        PERMISSION_REQUIRED,
        GRANTED
    }

    fun getStatus(): Status {
        return try {
            if (!Shizuku.pingBinder()) return Status.NOT_RUNNING
            if (Shizuku.isPreV11()) return Status.UNSUPPORTED_VERSION
            if (Shizuku.checkSelfPermission() == PackageManager.PERMISSION_GRANTED) {
                Status.GRANTED
            } else {
                Status.PERMISSION_REQUIRED
            }
        } catch (_: Throwable) {
            Status.NOT_RUNNING
        }
    }

    fun isAvailableAndGranted(): Boolean = getStatus() == Status.GRANTED

    fun requestPermission(): Boolean {
        return try {
            if (!Shizuku.pingBinder() || Shizuku.isPreV11()) return false
            if (Shizuku.checkSelfPermission() == PackageManager.PERMISSION_GRANTED) return true
            Shizuku.requestPermission(REQUEST_CODE_SHIZUKU)
            true
        } catch (_: Throwable) {
            false
        }
    }

    fun statusLabel(status: Status = getStatus()): String = when (status) {
        Status.NOT_RUNNING -> "OmniShizuku / Shizuku service not running"
        Status.UNSUPPORTED_VERSION -> "Update OmniShizuku / Shizuku (pre-v11 unsupported)"
        Status.PERMISSION_REQUIRED -> "Service running — permission needed"
        Status.GRANTED -> "Connected (non-root ADB privileges)"
    }
}
