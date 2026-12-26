package com.skydive.agent.guard

import com.skydive.agent.ai.ProposedAction
import org.junit.Assert.assertEquals
import org.junit.Test

class SkydiveGuardTest {
    @Test
    fun blocksArbitraryShellCommands() {
        val action = ProposedAction("1", "shell_exec", "rm -rf /", "Run shell", "low")
        assertEquals(SkydiveGuard.Decision.DENY, SkydiveGuard.evaluate(action, autoApproveLowRisk = true))
    }

    @Test
    fun requiresApprovalForDestructiveActionsEvenWhenAutoApproveOn() {
        val action = ProposedAction("2", "app_uninstall", "com.example.app", "Uninstall app", "high")
        assertEquals(SkydiveGuard.Decision.REQUIRE_APPROVAL, SkydiveGuard.evaluate(action, autoApproveLowRisk = true))
    }

    @Test
    fun allowsLowRiskReadActionWhenConfigured() {
        val action = ProposedAction("3", "inspect_device", "system", "Read ABI & RAM", "low")
        assertEquals(SkydiveGuard.Decision.ALLOW, SkydiveGuard.evaluate(action, autoApproveLowRisk = true))
    }
}
