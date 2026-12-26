package com.skydive.agent

import android.Manifest
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.content.pm.PackageManager
import android.os.Build
import android.os.Bundle
import android.provider.Settings
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import androidx.core.content.ContextCompat
import com.skydive.agent.ai.AgentMode
import com.skydive.agent.ai.ProposedAction
import com.skydive.agent.ai.PuterAiProvider
import com.skydive.agent.ai.SkydiveActionLoop
import com.skydive.agent.guard.SkydiveGuard
import com.skydive.agent.intents.SkydiveIntentExecutor
import com.skydive.agent.service.SkydiveAccessibilityService
import com.skydive.agent.service.SkydiveWakeService
import com.skydive.agent.shizuku.OmniShizukuBridge
import com.skydive.agent.ui.theme.*
import kotlinx.coroutines.launch
import rikka.shizuku.Shizuku

class MainActivity : ComponentActivity() {
    private val prefs by lazy { getSharedPreferences("skydive_prefs", Context.MODE_PRIVATE) }
    private val ai by lazy { PuterAiProvider { prefs.getString("puter_token", null) } }

    private var wakeCommandState by mutableStateOf<String?>(null)
    private var micGranted by mutableStateOf(false)
    private var notifGranted by mutableStateOf(true)
    private var shizukuStatus by mutableStateOf(OmniShizukuBridge.Status.NOT_RUNNING)
    private var onboardingDone by mutableStateOf(false)

    private val micPermissionLauncher = registerForActivityResult(
        ActivityResultContracts.RequestPermission()
    ) { granted ->
        micGranted = granted
    }

    private val notifPermissionLauncher = registerForActivityResult(
        ActivityResultContracts.RequestPermission()
    ) { granted ->
        notifGranted = granted
    }

    private val shizukuPermissionListener = Shizuku.OnRequestPermissionResultListener { requestCode, _ ->
        if (requestCode == OmniShizukuBridge.REQUEST_CODE_SHIZUKU) {
            shizukuStatus = OmniShizukuBridge.getStatus()
        }
    }

    private val shizukuBinderListener = Shizuku.OnBinderReceivedListener {
        shizukuStatus = OmniShizukuBridge.getStatus()
    }

    private val wakeReceiver = object : BroadcastReceiver() {
        override fun onReceive(context: Context?, intent: Intent?) {
            val cmd = intent?.getStringExtra(SkydiveWakeService.EXTRA_COMMAND) ?: return
            wakeCommandState = cmd
        }
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        onboardingDone = prefs.getBoolean("perms_onboarded", false)
        refreshPermissionStates()

        runCatching {
            Shizuku.addRequestPermissionResultListener(shizukuPermissionListener)
            Shizuku.addBinderReceivedListener(shizukuBinderListener)
        }

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            registerReceiver(
                wakeReceiver,
                IntentFilter(SkydiveWakeService.BROADCAST_COMMAND),
                RECEIVER_NOT_EXPORTED
            )
        } else {
            @Suppress("DEPRECATION")
            registerReceiver(wakeReceiver, IntentFilter(SkydiveWakeService.BROADCAST_COMMAND))
        }

        setContent {
            SkydiveTheme {
                if (!onboardingDone) {
                    PermissionOnboardingScreen(
                        micGranted = micGranted,
                        notifGranted = notifGranted,
                        accessibilityOn = SkydiveAccessibilityService.instance != null,
                        shizukuStatus = shizukuStatus,
                        onRequestMic = { micPermissionLauncher.launch(Manifest.permission.RECORD_AUDIO) },
                        onRequestNotif = {
                            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                                notifPermissionLauncher.launch(Manifest.permission.POST_NOTIFICATIONS)
                            }
                        },
                        onOpenAccessibility = {
                            startActivity(Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS))
                        },
                        onRequestShizuku = {
                            OmniShizukuBridge.requestPermission()
                            shizukuStatus = OmniShizukuBridge.getStatus()
                        },
                        onContinue = {
                            prefs.edit().putBoolean("perms_onboarded", true).apply()
                            onboardingDone = true
                        }
                    )
                } else {
                    SkydiveAgentScreen(
                        initialToken = prefs.getString("puter_token", "").orEmpty(),
                        onSaveToken = { prefs.edit().putString("puter_token", it.trim()).apply() },
                        onStartWake = { enableWakeWord() },
                        onStopWake = { stopService(Intent(this, SkydiveWakeService::class.java)) },
                        onOpenPermissions = { onboardingDone = false },
                        ai = ai,
                        shizukuStatus = shizukuStatus,
                        wakeCommand = wakeCommandState,
                        onConsumeWake = { wakeCommandState = null },
                        onLaunchApp = { SkydiveIntentExecutor.launchApp(this, it) },
                        onOpenSettings = { SkydiveIntentExecutor.openSystemSettings(this, it) }
                    )
                }
            }
        }
    }

    override fun onResume() {
        super.onResume()
        refreshPermissionStates()
    }

    private fun refreshPermissionStates() {
        micGranted = ContextCompat.checkSelfPermission(
            this, Manifest.permission.RECORD_AUDIO
        ) == PackageManager.PERMISSION_GRANTED
        notifGranted = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            ContextCompat.checkSelfPermission(
                this, Manifest.permission.POST_NOTIFICATIONS
            ) == PackageManager.PERMISSION_GRANTED
        } else true
        shizukuStatus = OmniShizukuBridge.getStatus()
    }

    private fun enableWakeWord() {
        if (!micGranted) {
            micPermissionLauncher.launch(Manifest.permission.RECORD_AUDIO)
            return
        }
        val intent = Intent(this, SkydiveWakeService::class.java)
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            startForegroundService(intent)
        } else {
            startService(intent)
        }
    }

    override fun onDestroy() {
        runCatching {
            Shizuku.removeRequestPermissionResultListener(shizukuPermissionListener)
            Shizuku.removeBinderReceivedListener(shizukuBinderListener)
            unregisterReceiver(wakeReceiver)
        }
        super.onDestroy()
    }
}

@Composable
fun PermissionOnboardingScreen(
    micGranted: Boolean,
    notifGranted: Boolean,
    accessibilityOn: Boolean,
    shizukuStatus: OmniShizukuBridge.Status,
    onRequestMic: () -> Unit,
    onRequestNotif: () -> Unit,
    onOpenAccessibility: () -> Unit,
    onRequestShizuku: () -> Unit,
    onContinue: () -> Unit
) {
    Scaffold(containerColor = SkydiveObsidian) { padding ->
        Column(
            modifier = Modifier
                .fillMaxSize()
                .background(SkydiveObsidian)
                .padding(padding)
                .padding(24.dp),
            verticalArrangement = Arrangement.spacedBy(16.dp)
        ) {
            Text("SKYDIVE permissions", style = MaterialTheme.typography.headlineSmall, color = SkydiveInk)
            Text(
                "Grant the access SKYDIVE needs before operating your phone. You can change or revoke any of these anytime.",
                style = MaterialTheme.typography.bodySmall,
                color = SkydiveMuted
            )

            HorizontalDivider(color = SkydiveHairline)

            PermissionRow(
                title = "Microphone",
                detail = "Required for “Hey Skydive” wake listening and voice commands.",
                status = if (micGranted) "Granted" else "Tap to allow",
                done = micGranted,
                onClick = onRequestMic
            )
            PermissionRow(
                title = "Notifications",
                detail = "Shows active listening indicator and approval prompts.",
                status = if (notifGranted) "Granted" else "Tap to allow",
                done = notifGranted,
                onClick = onRequestNotif
            )
            PermissionRow(
                title = "Accessibility Control",
                detail = "Lets SKYDIVE read UI labels, tap, type, scroll, and swipe inside other apps.",
                status = if (accessibilityOn) "Enabled" else "Open Settings",
                done = accessibilityOn,
                onClick = onOpenAccessibility
            )
            PermissionRow(
                title = "OmniShizuku / Shizuku (optional)",
                detail = "Non-root ADB-level APIs via official Shizuku API 13.1.5.",
                status = OmniShizukuBridge.statusLabel(shizukuStatus),
                done = shizukuStatus == OmniShizukuBridge.Status.GRANTED,
                onClick = onRequestShizuku
            )

            Spacer(Modifier.weight(1f))
            Button(onClick = onContinue, modifier = Modifier.fillMaxWidth()) {
                Text("Continue to SKYDIVE")
            }
        }
    }
}

@Composable
private fun PermissionRow(
    title: String,
    detail: String,
    status: String,
    done: Boolean,
    onClick: () -> Unit
) {
    Row(
        modifier = Modifier.fillMaxWidth(),
        horizontalArrangement = Arrangement.SpaceBetween,
        verticalAlignment = Alignment.CenterVertically
    ) {
        Column(modifier = Modifier.weight(1f).padding(end = 12.dp)) {
            Text(title, color = SkydiveInk, style = MaterialTheme.typography.titleSmall)
            Text(detail, color = SkydiveMuted, style = MaterialTheme.typography.bodySmall)
            Text(status, color = if (done) SkydiveAccent else SkydiveWarn, style = MaterialTheme.typography.labelSmall)
        }
        OutlinedButton(onClick = onClick) {
            Text(if (done) "Done" else "Grant")
        }
    }
}

@Composable
fun SkydiveAgentScreen(
    initialToken: String,
    onSaveToken: (String) -> Unit,
    onStartWake: () -> Unit,
    onStopWake: () -> Unit,
    onOpenPermissions: () -> Unit,
    ai: PuterAiProvider,
    shizukuStatus: OmniShizukuBridge.Status,
    wakeCommand: String?,
    onConsumeWake: () -> Unit,
    onLaunchApp: (String) -> Boolean,
    onOpenSettings: (String) -> Boolean
) {
    val scope = rememberCoroutineScope()
    var tokenInput by remember { mutableStateOf(initialToken) }
    var wakeEnabled by remember { mutableStateOf(false) }
    var command by remember { mutableStateOf("") }
    var status by remember { mutableStateOf("Idle") }
    var pendingApproval by remember { mutableStateOf<ProposedAction?>(null) }

    val loop = remember(ai) {
        SkydiveActionLoop(
            ai = ai,
            onStepUpdate = { status = it },
            onNeedsApproval = { pendingApproval = it },
            onLaunchApp = onLaunchApp,
            onOpenSettings = onOpenSettings
        )
    }

    fun runGoal(goal: String) {
        if (goal.isBlank()) return
        scope.launch { loop.runGoal(goal) }
    }

    LaunchedEffect(wakeCommand) {
        if (!wakeCommand.isNullOrBlank()) {
            command = wakeCommand
            runGoal(wakeCommand)
            onConsumeWake()
        }
    }

    Scaffold(containerColor = SkydiveObsidian) { padding ->
        Column(
            modifier = Modifier
                .fillMaxSize()
                .background(SkydiveObsidian)
                .padding(padding)
                .padding(20.dp),
            verticalArrangement = Arrangement.spacedBy(14.dp)
        ) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Text("SKYDIVE", style = MaterialTheme.typography.titleLarge, color = SkydiveInk)
                TextButton(onClick = onOpenPermissions) {
                    Text("Permissions", color = SkydiveAccent)
                }
            }

            Text(
                "OmniShizuku: ${OmniShizukuBridge.statusLabel(shizukuStatus)}",
                style = MaterialTheme.typography.bodySmall,
                color = SkydiveMuted
            )

            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Text("Wake word (“Hey Skydive”)", color = SkydiveInk)
                Switch(
                    checked = wakeEnabled,
                    onCheckedChange = {
                        wakeEnabled = it
                        if (it) onStartWake() else onStopWake()
                    }
                )
            }

            OutlinedTextField(
                value = tokenInput,
                onValueChange = { tokenInput = it },
                modifier = Modifier.fillMaxWidth(),
                label = { Text("Puter Auth Token") },
                singleLine = true
            )
            Button(onClick = { onSaveToken(tokenInput); status = "Puter token saved" }) {
                Text("Save Puter token")
            }

            Text(status, color = SkydiveAccent, style = MaterialTheme.typography.bodySmall)

            pendingApproval?.let { action ->
                HorizontalDivider(color = SkydiveHairline)
                Text("Approve ${action.type} on ${action.target}?", color = SkydiveWarn)
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    OutlinedButton(onClick = { pendingApproval = null; status = "Denied" }) { Text("Deny") }
                    Button(onClick = {
                        val a11y = SkydiveAccessibilityService.instance
                        if (action.type == "tap_element") a11y?.clickByText(action.target)
                        pendingApproval = null
                        status = "Approved"
                    }) { Text("Approve") }
                }
            }

            Spacer(Modifier.weight(1f))

            Row(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
                OutlinedTextField(
                    value = command,
                    onValueChange = { command = it },
                    modifier = Modifier.weight(1f),
                    placeholder = { Text("Tell SKYDIVE what to do…") },
                    singleLine = true
                )
                Button(onClick = { val c = command; command = ""; runGoal(c) }) { Text("Go") }
                TextButton(onClick = { loop.stop() }) { Text("Stop", color = SkydiveDanger) }
            }
        }
    }
}
