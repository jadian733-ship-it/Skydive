package com.skydive.agent.ai

import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import org.json.JSONArray
import org.json.JSONObject
import java.io.BufferedReader
import java.io.InputStreamReader
import java.io.OutputStreamWriter
import java.net.HttpURLConnection
import java.net.URL

/**
 * Real Puter AI client using Puter's OpenAI-compatible REST gateway:
 *   POST https://api.puter.com/puterai/openai/v1/chat/completions
 * Auth token is provided by the user (puter.com/dashboard#account -> Create token)
 * and NEVER hardcoded into the APK or source repository.
 */
class PuterAiProvider(
    private val tokenProvider: () -> String?
) : AiProvider {
    override val providerName: String = "Puter"

    private val endpoint = "https://api.puter.com/puterai/openai/v1/chat/completions"

    override suspend fun planGoal(
        goal: String,
        mode: AgentMode,
        deviceSummary: String
    ): Result<PlanResponse> = withContext(Dispatchers.IO) {
        val token = tokenProvider()?.trim().orEmpty()
        if (token.isEmpty()) {
            return@withContext Result.failure(IllegalStateException("Sign in with a Puter Auth Token first."))
        }

        val systemPrompt = """
            You are SKYDIVE, an autonomous Android agent controlling the user's phone.
            Mode: ${mode.name.lowercase()}. Device: $deviceSummary.
            Return ONLY valid JSON:
            {"summary":"short explanation","steps":[{"id":"1","type":"launch_app|tap_element|scroll_view|read_ui_tree|open_settings|inspect_device|send_message|app_uninstall|file_delete","target":"app or label","summary":"what to do","riskLevel":"low|medium|high"}]}
            Never emit arbitrary shell commands. Mark destructive actions as high risk.
        """.trimIndent()

        runCatching {
            val rawText = callChatCompletions(token, systemPrompt, goal)
            val json = JSONObject(rawText)
            val arr = json.optJSONArray("steps") ?: JSONArray()
            val steps = buildList {
                for (i in 0 until arr.length()) {
                    val o = arr.getJSONObject(i)
                    add(
                        ProposedAction(
                            id = o.optString("id", (i + 1).toString()),
                            type = o.optString("type", "read_ui_tree"),
                            target = o.optString("target", ""),
                            summary = o.optString("summary", ""),
                            riskLevel = o.optString("riskLevel", "medium")
                        )
                    )
                }
            }
            PlanResponse(summary = json.optString("summary", "Ready."), steps = steps)
        }
    }

    override suspend fun chat(
        message: String,
        history: List<Pair<String, String>>
    ): Result<String> = withContext(Dispatchers.IO) {
        val token = tokenProvider()?.trim().orEmpty()
        if (token.isEmpty()) {
            return@withContext Result.failure(IllegalStateException("Sign in with a Puter Auth Token first."))
        }
        runCatching {
            callChatCompletions(
                token,
                "You are SKYDIVE, a fast voice-first Android agent. Be direct and concise.",
                message
            )
        }
    }

    private fun callChatCompletions(token: String, system: String, user: String): String {
        val conn = (URL(endpoint).openConnection() as HttpURLConnection).apply {
            requestMethod = "POST"
            connectTimeout = 15000
            readTimeout = 30000
            doOutput = true
            setRequestProperty("Authorization", "Bearer $token")
            setRequestProperty("Content-Type", "application/json")
        }

        val payload = JSONObject().apply {
            put("model", "gpt-4o-mini")
            put(
                "messages",
                JSONArray().apply {
                    put(JSONObject().put("role", "system").put("content", system))
                    put(JSONObject().put("role", "user").put("content", user))
                }
            )
        }

        OutputStreamWriter(conn.outputStream).use { it.write(payload.toString()) }

        val code = conn.responseCode
        val stream = if (code in 200..299) conn.inputStream else conn.errorStream
        val body = BufferedReader(InputStreamReader(stream)).use { it.readText() }
        if (code !in 200..299) {
            throw RuntimeException("Puter API error $code: $body")
        }
        val root = JSONObject(body)
        return root.getJSONArray("choices")
            .getJSONObject(0)
            .getJSONObject("message")
            .getString("content")
            .trim()
    }
}
