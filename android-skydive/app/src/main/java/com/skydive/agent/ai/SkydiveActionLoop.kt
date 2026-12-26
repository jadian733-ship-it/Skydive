package com.skydive.agent.ai

import com.skydive.agent.guard.SkydiveGuard
import com.skydive.agent.service.SkydiveAccessibilityService
import com.skydive.agent.shizuku.OmniShizukuBridge
import kotlinx.coroutines.delay

/**
 * Closed-loop real-time execution coordinator:
 * 1. Read active app screen snapshot via AccessibilityService
 * 2. Ask Puter AI for the next structured step
 * 3. Enforce SKYDIVE Guard policy before every action
 * 4. Execute via Accessibility / Intents / verified OmniShizuku status
 * 5. Pause briefly and repeat up to maxSteps or until stopped
 */
class SkydiveActionLoop(
    private val ai: PuterAiProvider,
    private val onStepUpdate: (String) -> Unit,
    private val onNeedsApproval: (ProposedAction) -> Unit,
    private val onLaunchApp: (String) -> Boolean,
    private val onOpenSettings: (String) -> Boolean
) {
    @Volatile
    private var cancelled = false

    fun stop() {
        cancelled = true
        SkydiveAccessibilityService.instance?.emergencyStopped = true
    }

    suspend fun runGoal(goal: String, maxSteps: Int = 8) {
        cancelled = false
        val a11y = SkydiveAccessibilityService.instance
        if (a11y != null) a11y.emergencyStopped = false

        val shizukuStatus = OmniShizukuBridge.statusLabel()
        for (attempt in 1..maxSteps) {
            if (cancelled) {
                onStepUpdate("Stopped by user.")
                return
            }

            val uiSnapshot = a11y?.dumpInteractiveTree()?.toString() ?: "{\"package\":\"none\",\"nodes\":[]}"
            onStepUpdate("Step $attempt/$maxSteps · inspecting screen…")

            val result = ai.planGoal(
                goal = "Goal: $goal\nCurrent screen JSON: $uiSnapshot\nOmniShizuku: $shizukuStatus",
                mode = AgentMode.AUTONOMOUS,
                deviceSummary = "Android ARMv7 · Accessibility=${a11y != null} · Shizuku=${OmniShizukuBridge.isAvailableAndGranted()}"
            )

            val plan = result.getOrElse {
                onStepUpdate("Puter error: ${it.message}")
                return
            }

            val next = plan.steps.firstOrNull()
            if (next == null) {
                onStepUpdate(plan.summary)
                return
            }

            val decision = SkydiveGuard.evaluate(next, autoApproveLowRisk = true)
            if (decision == SkydiveGuard.Decision.DENY) {
                onStepUpdate("Blocked unsafe action: ${next.type}")
                return
            }
            if (decision == SkydiveGuard.Decision.REQUIRE_APPROVAL) {
                onStepUpdate("Awaiting approval for ${next.type} on ${next.target}")
                onNeedsApproval(next)
                return
            }

            val ok = executeSafeAction(next, a11y)
            onStepUpdate(if (ok) "Done: ${next.summary}" else "Could not perform: ${next.summary}")
            delay(650L)
        }
    }

    private fun executeSafeAction(action: ProposedAction, a11y: SkydiveAccessibilityService?): Boolean {
        return when (action.type) {
            "launch_app" -> onLaunchApp(action.target)
            "open_settings" -> onOpenSettings(action.target)
            "tap_element" -> a11y?.clickByText(action.target) ?: false
            "scroll_view" -> a11y?.scroll(action.target) ?: false
            "read_ui_tree" -> a11y != null
            else -> false
        }
    }
}
