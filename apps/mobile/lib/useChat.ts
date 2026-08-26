import { useState, useCallback, useRef, useEffect } from "react";
import {
    type Message,
    type StreamError,
    streamChat,
    getConversation,
    createConversation,
} from "./api";

const MIN_SEND_INTERVAL_MS = 500;

export interface ChatError {
    title: string;
    message: string;
    detail?: string;
    code?: string;
    retryable?: boolean;
    timestamp: number;
}

interface UseChatReturn {
    messages: Message[];
    isStreaming: boolean;
    error: ChatError | null;
    sendMessage: (text: string) => Promise<void>;
    stopStreaming: () => void;
    retryLastMessage: () => Promise<void>;
    canRetry: boolean;
    loadConversation: (id: string) => Promise<void>;
    startNewConversation: () => Promise<string | null>;
    currentConversationId: string | null;
    conversationTitle: string;
    setConversationTitle: (title: string) => void;
    clearError: () => void;
}

export function useChat(userIp: string | null): UseChatReturn {
    const [messages, setMessages] = useState<Message[]>([]);
    const [isStreaming, setIsStreaming] = useState(false);
    const [error, setError] = useState<ChatError | null>(null);
    const [lastFailedMessage, setLastFailedMessage] = useState<string | null>(null);
    const [currentConversationId, setCurrentConversationId] = useState<string | null>(
        null
    );
    const [conversationTitle, setConversationTitle] = useState("New Chat");

    const abortRef = useRef<(() => void) | null>(null);
    const stopRequestedRef = useRef(false);
    const streamingTextRef = useRef("");
    const lastSendAtRef = useRef(0);

    useEffect(() => {
        return () => {
            abortRef.current?.();
        };
    }, []);

    const loadConversation = useCallback(
        async (id: string) => {
            if (!userIp) {
                setError({
                    title: "Not ready",
                    message: "User identity is still loading.",
                    timestamp: Date.now(),
                });
                return;
            }

            try {
                setError(null);
                const conversation = await getConversation(id, userIp);
                setMessages(conversation.messages || []);
                setCurrentConversationId(id);
                setConversationTitle(conversation.title || "New Chat");
            } catch (err: any) {
                setError({
                    title: "Load failed",
                    message: "Unable to load this conversation.",
                    detail: err?.message,
                    timestamp: Date.now(),
                });
                console.error(err);
            }
        },
        [userIp]
    );

    const startNewConversation = useCallback(async (): Promise<string | null> => {
        if (!userIp) {
            return null;
        }

        try {
            setError(null);
            const conversation = await createConversation(userIp);
            setMessages([]);
            setCurrentConversationId(conversation.id);
            setConversationTitle("New Chat");
            setLastFailedMessage(null);
            return conversation.id;
        } catch (err: any) {
            setError({
                title: "Create failed",
                message: "Unable to start a new conversation.",
                detail: err?.message,
                timestamp: Date.now(),
            });
            console.error(err);
            return null;
        }
    }, [userIp]);

    const sendMessage = useCallback(
        async (text: string) => {
            const trimmed = text.trim();
            if (!trimmed || !userIp || isStreaming) {
                return;
            }

            const now = Date.now();
            if (now - lastSendAtRef.current < MIN_SEND_INTERVAL_MS) {
                setError({
                    title: "Slow down",
                    message: "You're sending messages too quickly. Try again in a moment.",
                    timestamp: Date.now(),
                });
                return;
            }
            lastSendAtRef.current = now;

            let convId = currentConversationId;

            // Auto-create conversation if none exists
            if (!convId) {
                convId = await startNewConversation();
                if (!convId) {
                    return;
                }
            }

            setError(null);
            setLastFailedMessage(null);
            setIsStreaming(true);
            streamingTextRef.current = "";
            stopRequestedRef.current = false;

            const userMessage: Message = { role: "user", content: trimmed };
            const assistantPlaceholder: Message = { role: "assistant", content: "" };
            setMessages((prev) => [...prev, userMessage, assistantPlaceholder]);

            const abort = await streamChat(convId, trimmed, userIp, {
                onToken: (token: string) => {
                    streamingTextRef.current += token;
                    setMessages((prev) => {
                        if (prev.length === 0) {
                            return prev;
                        }

                        const updated = [...prev];
                        updated[updated.length - 1] = {
                            role: "assistant",
                            content: streamingTextRef.current,
                        };
                        return updated;
                    });
                },
                onDone: (fullText: string) => {
                    if (fullText && fullText !== streamingTextRef.current) {
                        setMessages((prev) => {
                            if (prev.length === 0) {
                                return prev;
                            }

                            const updated = [...prev];
                            updated[updated.length - 1] = {
                                role: "assistant",
                                content: fullText,
                            };
                            return updated;
                        });
                    }
                    setIsStreaming(false);
                    stopRequestedRef.current = false;
                },
                onTitle: (title: string) => {
                    setConversationTitle(title);
                },
                onError: (errorInfo: StreamError) => {
                    setIsStreaming(false);
                    stopRequestedRef.current = false;
                    setError({
                        title: errorInfo.title,
                        message: errorInfo.message,
                        detail: errorInfo.detail,
                        code: errorInfo.code,
                        retryable: errorInfo.retryable,
                        timestamp: Date.now(),
                    });
                    setLastFailedMessage(trimmed);

                    if (!streamingTextRef.current) {
                        setMessages((prev) => prev.slice(0, -1));
                    }
                },
            });

            abortRef.current = abort;
            if (stopRequestedRef.current) {
                abortRef.current?.();
                stopRequestedRef.current = false;
            }
        },
        [userIp, currentConversationId, isStreaming, startNewConversation]
    );

    const stopStreaming = useCallback(() => {
        if (!isStreaming) {
            return;
        }

        stopRequestedRef.current = true;
        if (abortRef.current) {
            abortRef.current();
            stopRequestedRef.current = false;
        }
        setIsStreaming(false);
    }, [isStreaming]);

    const retryLastMessage = useCallback(async () => {
        if (!lastFailedMessage) {
            return;
        }

        await sendMessage(lastFailedMessage);
    }, [lastFailedMessage, sendMessage]);

    return {
        messages,
        isStreaming,
        error,
        sendMessage,
        stopStreaming,
        retryLastMessage,
        canRetry: Boolean(lastFailedMessage && !isStreaming),
        loadConversation,
        startNewConversation,
        currentConversationId,
        conversationTitle,
        setConversationTitle,
        clearError: () => setError(null),
    };
}
