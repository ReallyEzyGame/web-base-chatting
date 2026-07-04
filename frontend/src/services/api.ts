import type { HealthState, UserRequestPayload } from "../types/chat";

export async function checkHealth(): Promise<HealthState> {
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 3000);

    const response = await fetch("/health", {
      signal: controller.signal,
      headers: { "Cache-Control": "no-cache" },
    });

    clearTimeout(timeoutId);
    if (response.ok) {
      return "online";
    }
    return "offline";
  } catch {
    return "offline";
  }
}

export async function loginUser(
  username: string,
  password: string,
): Promise<{
  success: boolean;
  id?: string;
  jwtToken?: string;
  error?: string;
  isDemo?: boolean;
}> {
  // Demo mode check or fallback
  if (
    username.toLowerCase().startsWith("demo") ||
    username.toLowerCase() == "guest"
  ) {
    await new Promise((resolve) => setTimeout(resolve, 600)); // Simulate network latency
    return {
      success: true,
      id: "demo-user-" + Math.floor(Math.random() * 1000),
      jwtToken: "demo_jwt_token_obsidian_val_" + Date.now(),
      isDemo: true,
    };
  }

  try {
    const response = await fetch("/api/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password }),
    });

    if (response.ok) {
      const data = await response.json();
      return {
        success: true,
        id: data.id || "user-" + Date.now(),
        jwtToken: data.jwt_token || "jwt_token_" + Date.now(),
      };
    } else {
      const errorData = await response
        .json()
        .catch(() => ({ error: "Authentication failed" }));
      return {
        success: false,
        error: errorData.error || `Error: Status ${response.status}`,
      };
    }
  } catch (error) {
    console.warn(
      "Backend /api/login unreachable, offering demo fallback if applicable",
      error,
    );
    return {
      success: false,
      error:
        'Backend Gateway unreachable at localhost:8080. Try logging in as "demo" or check if server is running.',
    };
  }
}

export async function signUpUser(
  username: string,
  email: string,
  password: string,
): Promise<{
  success: boolean;
  id?: string;
  jwtToken?: string;
  error?: string;
  isDemo?: boolean;
}> {
  try {
    const response = await fetch("/api/signup", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, email, password }),
    });

    if (response.ok) {
      const data = await response.json();
      return {
        success: true,
        id: data.id || "user-" + Date.now(),
        jwtToken: data.jwt_token || "jwt_token_" + Date.now(),
      };
    }
  } catch (error) {
    console.warn(
      "Backend /api/signup unreachable, offering demo fallback if applicable", error
    );
    return {
      success: false,
      error:
        "Backend Gateway unreachable at localhost:8080. Try logging again later",
    };
  }
}

export async function streamChatMessage(
  payload: UserRequestPayload,
  onChunk: (chunk: string) => void,
  onFinish: () => void,
  onError: (err: string) => void,
): Promise<() => void> {
  let isAborted = false;
  const abortController = new AbortController();

  const cancel = () => {
    isAborted = true;
    abortController.abort();
  };

  try {
    const response = await fetch("/api/chat", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Cache-Control": "no-cache",
      },
      body: JSON.stringify(payload),
      signal: abortController.signal,
    });

    if (!response.ok || !response.body) {
      throw new Error(`Server returned HTTP ${response.status}`);
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder("utf-8");
    let buffer = "";

    while (!isAborted) {
      const { value, done } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");

      // Keep the last partial line in the buffer
      buffer = lines.pop() || "";

      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed) continue;

        // Check if line is SSE data
        if (trimmed.startsWith("data:")) {
          let dataStr = trimmed.slice(5).trim();

          // Remove surrounding quotes if present (Gin JSON string format)
          if (dataStr.startsWith('"') && dataStr.endsWith('"')) {
            try {
              dataStr = JSON.parse(dataStr);
            } catch {
              dataStr = dataStr.slice(1, -1);
            }
          }

          if (dataStr) {
            onChunk(dataStr);
          }
        } else if (
          !trimmed.startsWith("event:") &&
          !trimmed.startsWith("id:")
        ) {
          // If it's raw text chunk without SSE prefix
          onChunk(trimmed + " ");
        }
      }
    }

    if (!isAborted) {
      onFinish();
    }
  } catch (error: any) {
    if (isAborted || error?.name === "AbortError") {
      onFinish();
      return cancel;
    }

    console.warn(
      "Backend streaming failed, using fallback simulated AI response for demo UX:",
      error,
    );

    try {
      // Graceful fallback simulation if backend offline
      const mockReply = `Here is a simulated response to "${payload.message}" using the **${payload.model_type}** model. The Go API Gateway or Python LLM service may be offline, but our minimalist chatting UI remains responsive and fluid! Let me know if you want me to generate more code snippets or assist with gRPC testing.`;
      const words = mockReply.split(" ");

      let i = 0;
      const interval = setInterval(() => {
        if (isAborted || i >= words.length) {
          clearInterval(interval);
          if (!isAborted) onFinish();
          return;
        }
        onChunk(words[i] + " ");
        i++;
      }, 80);

      return () => {
        isAborted = true;
        clearInterval(interval);
      };
    } catch (fallbackError: any) {
      onError(fallbackError?.message || "Stream connection failed");
    }
  }

  return cancel;
}
