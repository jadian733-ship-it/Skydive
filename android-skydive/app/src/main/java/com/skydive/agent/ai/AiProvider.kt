package com.skydive.agent.ai

import kotlinx.serialization.Serializable

enum class AgentMode { COMMAND, AUTONOMOUS, INITIATIVE }

enum class TaskState { PROPOSED, AWAITING_APPROVAL, RUNNING, PAUSED, COMPLETED, FAILED, CANCELLED }

@Serializable
data class ProposedAction(
    val id: String,
    val type: String,
    val target: String,
    val summary: String,
    val riskLevel: String
)

@Serializable
data class PlanResponse(
    val summary: String,
    val steps: List<ProposedAction>
)

/**
 * Pluggable AI provider boundary.
 * Puter integration connects via a user-authenticated session flow or secure backend proxy;
 * private credentials are NEVER embedded in the APK.
 */
interface AiProvider {
    val providerName: String
    suspend fun planGoal(goal: String, mode: AgentMode, deviceSummary: String): Result<PlanResponse>
    suspend fun chat(message: String, history: List<Pair<String, String>>): Result<String>
}
