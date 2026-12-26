package com.skydive.agent.service

import android.accessibilityservice.AccessibilityService
import android.accessibilityservice.GestureDescription
import android.graphics.Path
import android.graphics.Rect
import android.os.Bundle
import android.view.accessibility.AccessibilityEvent
import android.view.accessibility.AccessibilityNodeInfo
import org.json.JSONArray
import org.json.JSONObject

/**
 * Upgraded AccessibilityService for real-time AI control of other apps.
 * Exposes structured screen snapshots (labels + center coordinates), clicks,
 * targeted text input, scrolling, drag/swipe gestures, and global navigation.
 * Respects emergency stop and never bypasses secure surfaces or permission prompts.
 */
class SkydiveAccessibilityService : AccessibilityService() {
    companion object {
        @Volatile
        var instance: SkydiveAccessibilityService? = null
            private set
    }

    @Volatile
    var emergencyStopped: Boolean = false

    override fun onServiceConnected() {
        super.onServiceConnected()
        instance = this
    }

    override fun onAccessibilityEvent(event: AccessibilityEvent?) {
        if (emergencyStopped || event == null) return
    }

    override fun onInterrupt() {
        emergencyStopped = true
    }

    override fun onDestroy() {
        if (instance === this) instance = null
        super.onDestroy()
    }

    fun dumpInteractiveTree(maxNodes: Int = 55): JSONObject {
        val pkg = rootInActiveWindow?.packageName?.toString().orEmpty()
        val nodes = JSONArray()
        val root = rootInActiveWindow ?: return JSONObject().put("package", pkg).put("nodes", nodes)

        fun walk(node: AccessibilityNodeInfo?) {
            if (node == null || nodes.length() >= maxNodes) return
            val label = node.text?.toString()?.trim()?.takeIf { it.isNotEmpty() }
                ?: node.contentDescription?.toString()?.trim()?.takeIf { it.isNotEmpty() }
            val interesting = node.isClickable || node.isEditable || node.isScrollable || label != null
            if (interesting && node.isVisibleToUser) {
                val rect = Rect()
                node.getBoundsInScreen(rect)
                if (!rect.isEmpty) {
                    nodes.put(
                        JSONObject().apply {
                            if (label != null) put("label", label.take(80))
                            node.viewIdResourceName?.let { put("id", it.substringAfterLast('/')) }
                            put("x", rect.centerX())
                            put("y", rect.centerY())
                            if (node.isClickable) put("click", true)
                            if (node.isEditable) put("edit", true)
                            if (node.isScrollable) put("scroll", true)
                        }
                    )
                }
            }
            for (i in 0 until node.childCount) walk(node.getChild(i))
        }

        walk(root)
        return JSONObject().put("package", pkg).put("nodes", nodes)
    }

    fun clickByText(target: String): Boolean {
        if (emergencyStopped) return false
        val root = rootInActiveWindow ?: return false
        val matches = root.findAccessibilityNodeInfosByText(target)
        for (node in matches) {
            var current: AccessibilityNodeInfo? = node
            while (current != null) {
                if (current.isClickable) {
                    return current.performAction(AccessibilityNodeInfo.ACTION_CLICK)
                }
                current = current.parent
            }
        }
        return false
    }

    fun typeIntoTarget(targetHint: String?, text: String): Boolean {
        if (emergencyStopped) return false
        val root = rootInActiveWindow ?: return false
        val candidate = if (!targetHint.isNullOrBlank()) {
            root.findAccessibilityNodeInfosByText(targetHint)
                .firstOrNull { it.isEditable }
                ?: root.findFocus(AccessibilityNodeInfo.FOCUS_INPUT)
        } else {
            root.findFocus(AccessibilityNodeInfo.FOCUS_INPUT)
        } ?: return false

        candidate.performAction(AccessibilityNodeInfo.ACTION_FOCUS)
        val args = Bundle().apply {
            putCharSequence(AccessibilityNodeInfo.ACTION_ARGUMENT_SET_TEXT_CHARSEQUENCE, text)
        }
        return candidate.performAction(AccessibilityNodeInfo.ACTION_SET_TEXT, args)
    }

    fun scroll(direction: String): Boolean {
        if (emergencyStopped) return false
        val root = rootInActiveWindow ?: return false
        val action = if (direction.equals("backward", ignoreCase = true) || direction.equals("up", ignoreCase = true)) {
            AccessibilityNodeInfo.ACTION_SCROLL_BACKWARD
        } else {
            AccessibilityNodeInfo.ACTION_SCROLL_FORWARD
        }
        fun tryScroll(node: AccessibilityNodeInfo?): Boolean {
            if (node == null) return false
            if (node.isScrollable && node.performAction(action)) return true
            for (i in 0 until node.childCount) {
                if (tryScroll(node.getChild(i))) return true
            }
            return false
        }
        return tryScroll(root)
    }

    fun tapAt(x: Float, y: Float): Boolean {
        if (emergencyStopped) return false
        val path = Path().apply { moveTo(x, y) }
        val gesture = GestureDescription.Builder()
            .addStroke(GestureDescription.StrokeDescription(path, 0, 80))
            .build()
        return dispatchGesture(gesture, null, null)
    }

    fun swipe(x1: Float, y1: Float, x2: Float, y2: Float, durationMs: Long = 280L): Boolean {
        if (emergencyStopped) return false
        val path = Path().apply {
            moveTo(x1, y1)
            lineTo(x2, y2)
        }
        val gesture = GestureDescription.Builder()
            .addStroke(GestureDescription.StrokeDescription(path, 0, durationMs.coerceIn(60L, 1200L)))
            .build()
        return dispatchGesture(gesture, null, null)
    }

    fun pressGlobal(name: String): Boolean {
        if (emergencyStopped) return false
        val action = when (name.lowercase()) {
            "back" -> GLOBAL_ACTION_BACK
            "home" -> GLOBAL_ACTION_HOME
            "recents" -> GLOBAL_ACTION_RECENTS
            "notifications" -> GLOBAL_ACTION_NOTIFICATIONS
            else -> return false
        }
        return performGlobalAction(action)
    }
}
