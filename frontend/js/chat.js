document.addEventListener("DOMContentLoaded", () => {
  if (typeof AuthGuard !== "undefined" && !AuthGuard.requireRoles(["student"])) return;
  const form = document.querySelector("[data-chat-form]");
  const input = document.querySelector("[data-chat-input]");
  const transcript = document.querySelector("[data-chat-transcript]");
  const welcome = document.querySelector(".chat-welcome");
  const loading = document.querySelector("[data-chat-loading]");
  const sendButton = form?.querySelector('button[type="submit"]');
  const promptButtons = document.querySelectorAll("[data-chat-prompt]");

  if (!form || !input || !transcript || !loading || !sendButton) return;

  const apiBase = typeof API_BASE !== "undefined"
    ? API_BASE
    : (window.location.port === "5500" ? "http://127.0.0.1:8000" : "");
  const chatUrl = `${apiBase}/api/chat`;
  const scrollToEnd = () => transcript.scrollTo({
    top: transcript.scrollHeight,
    behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
  });

  const escapeHTML = (value) => String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

  const formatInlineMarkdown = (value) => escapeHTML(value)
    .replace(/\\\*/g, "*")
    .replace(/\\_/g, "_")
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/__(.+?)__/g, "<strong>$1</strong>")
    .replace(/(^|[^*])\*([^*\n]+)\*(?!\*)/g, "$1<em>$2</em>")
    .replace(/(^|[^_])_([^_\n]+)_(?!_)/g, "$1<em>$2</em>")
    .replace(/&lt;br\s*\/?&gt;/gi, "<br>");

  const renderMarkdown = (value) => {
    const lines = String(value ?? "").replace(/\r/g, "").split("\n");
    const blocks = [];
    let paragraph = [];
    let listType = "";
    let listItems = [];

    const flushParagraph = () => {
      if (!paragraph.length) return;
      blocks.push(`<p>${paragraph.map(formatInlineMarkdown).join("<br>")}</p>`);
      paragraph = [];
    };
    const flushList = () => {
      if (!listItems.length) return;
      const tag = listType === "ordered" ? "ol" : "ul";
      blocks.push(`<${tag}>${listItems.map((item) => `<li>${formatInlineMarkdown(item)}</li>`).join("")}</${tag}>`);
      listItems = [];
      listType = "";
    };

    const parseTableRow = (line) => {
      const normalized = line.trim().replace(/\\\|/g, "|").replace(/\\\s*$/, "");
      if (!normalized.includes("|")) return null;
      const cells = normalized.split("|");
      if (cells[0].trim() === "") cells.shift();
      if (cells[cells.length - 1]?.trim() === "") cells.pop();
      return cells.length > 1 ? cells.map((cell) => cell.trim()) : null;
    };

    const isTableDivider = (cells) =>
      cells?.every((cell) => /^:?-{3,}:?$/.test(cell.replace(/\s/g, "")));

    const formatTableCell = (cell) => formatInlineMarkdown(cell)
      .replace(/(<br>\s*)?•\s*/g, (match) => match.startsWith("<br>") ? "<br>• " : "• ");

    for (let index = 0; index < lines.length; index += 1) {
      const line = lines[index];
      const tableHeader = parseTableRow(line);
      const tableDivider = parseTableRow(lines[index + 1] || "");
      if (tableHeader && isTableDivider(tableDivider) && tableHeader.length === tableDivider.length) {
        flushParagraph();
        flushList();
        const rows = [];
        index += 2;
        while (index < lines.length) {
          const row = parseTableRow(lines[index]);
          if (!row) break;
          rows.push(row);
          index += 1;
        }
        index -= 1;
        const headerHTML = tableHeader.map((cell) => `<th scope="col">${formatTableCell(cell)}</th>`).join("");
        const rowsHTML = rows.map((row) => `<tr>${tableHeader.map((_, cellIndex) =>
          `<td>${formatTableCell(row[cellIndex] || "")}</td>`).join("")}</tr>`).join("");
        blocks.push(`<div class="chat-table-wrap" role="region" aria-label="Bảng trong câu trả lời" tabindex="0"><table><thead><tr>${headerHTML}</tr></thead><tbody>${rowsHTML}</tbody></table></div>`);
        continue;
      }

      const unordered = line.match(/^\s*\\?[*+-]\s+(.+)$/);
      const ordered = line.match(/^\s*\d+[.)]\s+(.+)$/);
      const nextListType = unordered ? "unordered" : ordered ? "ordered" : "";
      if (nextListType) {
        flushParagraph();
        if (listType && listType !== nextListType) flushList();
        listType = nextListType;
        listItems.push(unordered ? unordered[1] : ordered[1]);
        continue;
      }

      flushList();
      const heading = line.match(/^\s{0,3}(#{1,3})\s+(.+)$/);
      if (heading) {
        flushParagraph();
        const level = heading[1].length;
        blocks.push(`<h${level}>${formatInlineMarkdown(heading[2])}</h${level}>`);
      } else if (line.trim()) {
        paragraph.push(line);
      } else {
        flushParagraph();
      }
    }

    flushList();
    flushParagraph();
    return blocks.join("");
  };

  const addMessage = (sender, message, createdAt) => {
    const isUser = sender === "user";
    const article = document.createElement("article");
    article.className = `chat-message chat-message--${isUser ? "user" : "assistant"}`;

    const avatar = document.createElement("div");
    avatar.className = "chat-message-avatar";
    avatar.setAttribute("aria-hidden", "true");
    if (isUser) {
      avatar.textContent = "BẠN";
    } else {
      const icon = document.createElement("span");
      icon.className = "material-symbols-outlined";
      icon.textContent = "smart_toy";
      avatar.append(icon);
    }

    const content = document.createElement("div");
    content.className = "chat-message-content";
    const meta = document.createElement("div");
    meta.className = "chat-message-meta";
    const author = document.createElement("span");
    author.className = "chat-message-author";
    author.textContent = isUser ? "Bạn" : "CareerHub AI";
    const time = document.createElement("time");
    const timestamp = createdAt ? String(createdAt) : "";
    const hasTimezone = /(?:Z|[+-]\d{2}:?\d{2})$/i.test(timestamp);
    // SQLite may return a UTC timestamp without its timezone suffix; treat it as UTC.
    const date = timestamp
      ? new Date(hasTimezone ? timestamp : `${timestamp}Z`)
      : new Date();
    if (!Number.isNaN(date.getTime())) {
      time.dateTime = date.toISOString();
      time.textContent = new Intl.DateTimeFormat("vi-VN", { hour: "2-digit", minute: "2-digit" }).format(date);
    }
    meta.append(...(isUser ? [time, author] : [author, time]));

    const bubble = document.createElement("div");
    bubble.className = "chat-bubble";
    bubble.innerHTML = renderMarkdown(message);
    content.append(meta, bubble);
    article.append(avatar, content);
    transcript.insertBefore(article, loading);
    return article;
  };

  const showError = (message) => addMessage("assistant", message || "Không thể kết nối trợ lý AI. Vui lòng thử lại.");

  const parseResponse = async (response) => {
    let data;
    try {
      data = await response.json();
    } catch {
      throw new Error("Máy chủ trả về dữ liệu không hợp lệ.");
    }
    if (!response.ok) {
      const detail = data?.detail;
      const message = Array.isArray(detail)
        ? detail.map((item) => item.msg).filter(Boolean).join(" ")
        : detail || data?.message;
      throw new Error(message || `Yêu cầu thất bại (HTTP ${response.status}).`);
    }
    return data;
  };

  const getHeaders = (json = false) => {
    const headers = {};
    const token = localStorage.getItem("careerhub_token");
    if (token) headers.Authorization = `Bearer ${token}`;
    if (json) headers["Content-Type"] = "application/json";
    return headers;
  };

  const newChatButtons = document.querySelectorAll("[data-new-chat]");
  const sessionContainers = document.querySelectorAll("[data-chat-sessions]");
  let activeSessionId = null;
  let cachedSessions = [];

  const clearMessages = () => {
    transcript.querySelectorAll(".chat-message").forEach((el) => el.remove());
  };

  const setWelcomeVisible = (visible) => {
    if (welcome) welcome.hidden = !visible;
  };

  const formatSessionDate = (iso) => {
    if (!iso) return "";
    const ts = String(iso);
    const hasTz = /(?:Z|[+-]\d{2}:?\d{2})$/i.test(ts);
    const d = new Date(hasTz ? ts : `${ts}Z`);
    if (Number.isNaN(d.getTime())) return "";
    return new Intl.DateTimeFormat("vi-VN", {
      day: "2-digit",
      month: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    }).format(d);
  };

  const renderSessions = () => {
    sessionContainers.forEach((container) => {
      container.replaceChildren();
      if (!cachedSessions.length) {
        const p = document.createElement("p");
        p.className = "chat-history-empty";
        p.textContent = "Chưa có lịch sử chat.";
        container.append(p);
        return;
      }

      cachedSessions.forEach((session) => {
        const row = document.createElement("div");
        row.className = `chat-history-item${session.session_id === activeSessionId ? " is-active" : ""}`;

        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "chat-history-item-btn";
        btn.innerHTML = `
          <span class="chat-history-item-title">${escapeHTML(session.title)}</span>
          <span class="chat-history-item-meta">${escapeHTML(formatSessionDate(session.updated_at))} · ${session.message_count} tin</span>
        `;
        btn.addEventListener("click", () => selectSession(session.session_id));

        const delBtn = document.createElement("button");
        delBtn.type = "button";
        delBtn.className = "chat-history-delete";
        delBtn.title = "Xóa đoạn chat";
        delBtn.setAttribute("aria-label", "Xóa đoạn chat");
        delBtn.textContent = "×";
        delBtn.addEventListener("click", (e) => {
          e.stopPropagation();
          deleteSession(session.session_id);
        });

        row.append(btn, delBtn);
        container.append(row);
      });
    });
  };

  const startNewChat = () => {
    activeSessionId = null;
    clearMessages();
    setWelcomeVisible(true);
    renderSessions();
    input.focus();
  };

  const selectSession = async (sessionId) => {
    activeSessionId = sessionId;
    renderSessions();
    clearMessages();
    try {
      const response = await fetch(
        `${chatUrl}/history?session_id=${encodeURIComponent(sessionId)}`,
        { headers: getHeaders() }
      );
      const history = await parseResponse(response);
      if (history.length) {
        setWelcomeVisible(false);
        history.forEach((item) => addMessage(item.sender, item.message, item.created_at));
        scrollToEnd();
      } else {
        setWelcomeVisible(true);
      }
    } catch (error) {
      setWelcomeVisible(false);
      showError(error.message);
    }
  };

  const deleteSession = async (sessionId) => {
    try {
      const response = await fetch(
        `${chatUrl}/sessions/${encodeURIComponent(sessionId)}`,
        { method: "DELETE", headers: getHeaders() }
      );
      await parseResponse(response);
      cachedSessions = cachedSessions.filter((s) => s.session_id !== sessionId);
      if (activeSessionId === sessionId) {
        if (cachedSessions.length > 0) {
          await selectSession(cachedSessions[0].session_id);
        } else {
          startNewChat();
        }
      } else {
        renderSessions();
      }
    } catch (error) {
      showError(error.message);
    }
  };

  const loadSessions = async (autoSelectLatest = true) => {
    if (!localStorage.getItem("careerhub_token")) {
      setWelcomeVisible(false);
      showError("Vui lòng đăng nhập bằng tài khoản sinh viên để sử dụng trợ lý và xem lịch sử chat.");
      return;
    }
    try {
      const response = await fetch(`${chatUrl}/sessions`, { headers: getHeaders() });
      cachedSessions = await parseResponse(response);
      if (autoSelectLatest && cachedSessions.length > 0) {
        await selectSession(cachedSessions[0].session_id);
      } else {
        renderSessions();
      }
    } catch (error) {
      setWelcomeVisible(false);
      showError(error.message);
    }
  };

  newChatButtons.forEach((button) => button.addEventListener("click", startNewChat));

  promptButtons.forEach((button) => button.addEventListener("click", () => {
    input.value = button.dataset.chatPrompt || "";
    input.focus();
  }));

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const message = input.value.trim();
    if (!message || sendButton.disabled) return;

    setWelcomeVisible(false);
    addMessage("user", message);
    input.value = "";
    loading.hidden = false;
    loading.classList.add("is-visible");
    sendButton.disabled = true;
    form.setAttribute("aria-busy", "true");
    scrollToEnd();

    try {
      const response = await fetch(chatUrl, {
        method: "POST",
        headers: getHeaders(true),
        body: JSON.stringify({ message, session_id: activeSessionId }),
      });
      const data = await parseResponse(response);
      if (data.session_id) {
        activeSessionId = data.session_id;
      }
      addMessage("assistant", data.reply);
      await loadSessions(false);
    } catch (error) {
      showError(error.message);
    } finally {
      loading.hidden = true;
      loading.classList.remove("is-visible");
      sendButton.disabled = false;
      form.removeAttribute("aria-busy");
      input.focus();
      scrollToEnd();
    }
  });

  input.addEventListener("keydown", (event) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      form.requestSubmit();
    }
  });

  loadSessions(true);
});
