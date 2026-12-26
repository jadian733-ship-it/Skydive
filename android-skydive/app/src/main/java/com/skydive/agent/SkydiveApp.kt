package com.skydive.agent

import android.app.Application
import com.skydive.agent.device.DeviceDiagnostics

class SkydiveApp : Application() {
    lateinit var deviceProfile: DeviceDiagnostics.Profile
        private set

    override fun onCreate() {
        super.onCreate()
        deviceProfile = DeviceDiagnostics.inspect(this)
    }
}
