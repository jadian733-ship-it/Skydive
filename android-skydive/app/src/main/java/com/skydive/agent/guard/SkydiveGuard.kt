package com.skydive.agent.guard

import com.skydive.agent.ai.ProposedAction

/**
 * SKYDIVE Guard enforces least-privilege execution policies.
 * Model-proposed shell commands are always blocked. Sensitive/destructive
 * actions always require explicit human approval regardless of autonomy mode.
 */
object SkydiveGuard {
    enum class Decision { ALLOW, REQUIRE_APPROVAL, DENY }

    private val allowedActionTypes = setOf(
        "inspect_device",
        "list_apps",
        "launch_app",
        "read_ui_tree",
        "open_settings",
        "tap_element",
        "scroll_view",
        "draft_note",
        "create_file",
        "app_uninstall",
        "file_delete",
        "send_message",
        "purchase",
        "security_change",
        "install_app"
    )

    private val alwaysConfirmTypes = setOf(
        "app_uninstall",
        "file_delete",
        "send_message",
        "purchase",
        "security_change",
        "install_app"
    )

    private val forbiddenTypes = setOf(
        "shell_exec",
        "root_command",
        "bypass_permission",
        "silent_record"
    )

    fun evaluate(action: ProposedAction, autoApproveLowRisk: Boolean): Decision {
        if (action.type in forbiddenTypes || action.type !in allowedActionTypes) {
            return Decision.DENY
        }
        if (action.type in alwaysConfirmTypes || action.riskLevel.equals("high", ignoreCase = true)) {
            return Decision.REQUIRE_APPROVAL
        }
        return if (autoApproveLowRisk && action.riskLevel.equals("low", ignoreCase = true)) {
            Decision.ALLOW
        } else {
            Decision.REQUIRE_APPROVAL
        }
    }
}
