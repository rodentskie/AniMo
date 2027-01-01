import { create } from "zustand"
import {
  CHAT_HISTORY_ENTRY_MAX_LENGTH,
  CHAT_HISTORY_MAX_ENTRIES,
  type ChatAnswer,
  type ChatQuota,
  type ChatResponse,
  type ChatStatus,
  type ChatTurn,
} from "@/types/chat"

const CHAT_URL = "/api/chat"
const SIGNED_OUT_ERROR = "Please sign in again."
const CONNECTION_ERROR = "Couldn't reach the assistant. Check your connection and try again."
const GENERIC_ERROR = "Something went wrong. Please try again."

interface ChatState {
  // The signed-in user the conversation belongs to.
  userId: string | null
  isOpen: boolean
  // Answered questions only, as user and assistant pairs.
  messages: ChatTurn[]
  draft: string
  // The question waiting for an answer.
  pending: string | null
  error: string | null
  isUnavailable: boolean
  quota: ChatQuota | null
  hasDataAccess: boolean
  setUser: (userId: string) => void
  open: () => void
  close: () => void
  setDraft: (draft: string) => void
  send: (text: string) => Promise<void>
  reset: () => void
}

const EMPTY = {
  userId: null,
  isOpen: false,
  messages: [],
  draft: "",
  pending: null,
  error: null,
  isUnavailable: false,
  quota: null,
  hasDataAccess: false,
} satisfies Partial<ChatState>

interface ChatResult<T> extends ChatResponse<T> {
  status: number
}

async function request<T>(init?: RequestInit): Promise<ChatResult<T>> {
  try {
    // An expired session is redirected to the sign-in page by the proxy; don't follow it.
    const response = await fetch(CHAT_URL, { ...init, redirect: "manual" })
    if (response.type === "opaqueredirect") return { success: false, error: SIGNED_OUT_ERROR, status: 401 }
    const body = (await response.json().catch(() => ({ success: false, error: GENERIC_ERROR }))) as ChatResponse<T>
    return { ...body, status: response.status }
  } catch {
    return { success: false, error: CONNECTION_ERROR, status: 0 }
  }
}

function toHistory(messages: ChatTurn[]): ChatTurn[] {
  return messages
    .slice(-CHAT_HISTORY_MAX_ENTRIES)
    .map(({ role, content }) => ({ role, content: content.slice(0, CHAT_HISTORY_ENTRY_MAX_LENGTH) }))
}

// Kept in memory only, so a reload clears it. AppShell remounts on every navigation and this has to survive that.
export const useChatStore = create<ChatState>()((set, get) => {
  // Bumped on reset, so a late reply never lands in the next user's conversation.
  let session = 0

  async function loadQuota() {
    const current = session
    const { success, data, error, status } = await request<ChatStatus>()
    if (current !== session) return
    if (success && data) {
      const { hasDataAccess, ...quota } = data
      set({ quota, hasDataAccess, isUnavailable: false })
    } else set({ error: error ?? GENERIC_ERROR, isUnavailable: status === 503 })
  }

  return {
    ...EMPTY,
    setUser: (userId) => {
      if (get().userId === userId) return
      if (get().userId !== null) get().reset()
      set({ userId })
    },
    open: () => {
      set({ isOpen: true, error: null })
      void loadQuota()
    },
    close: () => set({ isOpen: false }),
    setDraft: (draft) => set({ draft }),
    send: async (text) => {
      const message = text.trim()
      if (!message || get().pending !== null) return

      const current = session
      const history = toHistory(get().messages)
      set({ pending: message, draft: "", error: null })

      const { success, data, error, status } = await request<ChatAnswer>({
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message, history }),
      })
      if (current !== session) return

      if (success && data) {
        const { answer, limit, remaining } = data
        const pair: ChatTurn[] = [
          { role: "user", content: message },
          { role: "assistant", content: answer },
        ]
        set((state) => ({ pending: null, messages: [...state.messages, ...pair], quota: { limit, remaining } }))
        return
      }
      // Give the question back so it can be sent again, unless a new one was already typed.
      set((state) => ({
        pending: null,
        draft: state.draft || message,
        error: error ?? GENERIC_ERROR,
        isUnavailable: status === 503,
        quota: data ?? state.quota,
      }))
    },
    reset: () => {
      session++
      set(EMPTY)
    },
  }
})
