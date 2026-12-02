(() => {
  const SUPABASE_URL = "https://pmltlbgaazgfkhgxsaxu.supabase.co";
  const CHAT_ENDPOINT = SUPABASE_URL + "/functions/v1/portfolio-chat";
  const SESSION_KEY = "abrantyie-chat-session-v1";
  const sessionId = (() => {
    let id = localStorage.getItem(SESSION_KEY);
    if (!id || !/^[0-9a-f-]{36}$/i.test(id)) {
      id = crypto.randomUUID();
      localStorage.setItem(SESSION_KEY, id);
    }
    return id;
  })();

  const pathPrefix = location.pathname.includes("/pages/") ? "../" : "";
  const css = document.createElement("link");
  css.rel = "stylesheet";
  css.href = pathPrefix + "chat-widget.css";
  document.head.appendChild(css);

  const root = document.createElement("div");
  root.id = "ad-chat-root";
  root.innerHTML = `
    <button class="ad-chat-launch" type="button" aria-label="Open ABRANTYIE DIGITAL assistant">
      <span class="ad-chat-launch-mark">A</span>
      <span class="ad-chat-launch-label">Talk to us</span>
    </button>
    <section class="ad-chat-panel" aria-label="ABRANTYIE DIGITAL assistant" hidden>
      <header class="ad-chat-header">
        <div class="ad-chat-identity">
          <span class="ad-chat-mark">A<span></span></span>
          <div><strong>ABRANTYIE DIGITAL</strong><small>Digital studio assistant</small></div>
        </div>
        <button class="ad-chat-close" type="button" aria-label="Close chat">×</button>
      </header>
      <div class="ad-chat-status"><span></span> Usually replies quickly</div>
      <div class="ad-chat-messages" aria-live="polite"></div>
      <div class="ad-chat-suggestions">
        <button type="button" data-chat-suggest="What kind of websites do you build?">What do you build?</button>
        <button type="button" data-chat-suggest="I need a website for my business.">I need a website</button>
        <button type="button" data-chat-suggest="How does your process work?">How does it work?</button>
      </div>
      <form class="ad-chat-form">
        <textarea rows="1" maxlength="6000" placeholder="Ask about websites, SEO, automation..." aria-label="Message"></textarea>
        <button type="submit" aria-label="Send message">↗</button>
      </form>
      <div class="ad-chat-note">AI assistant · Ask anything about the studio</div>
    </section>`;
  document.body.appendChild(root);

  const panel = root.querySelector(".ad-chat-panel");
  const launch = root.querySelector(".ad-chat-launch");
  const close = root.querySelector(".ad-chat-close");
  const messagesEl = root.querySelector(".ad-chat-messages");
  const form = root.querySelector(".ad-chat-form");
  const input = form.querySelector("textarea");
  const suggestions = root.querySelector(".ad-chat-suggestions");
  let messages = [];
  let busy = false;
  let historyLoaded = false;
  let historyLoading = false;
  let conversationClosed = false;
  const welcomeMessage = "Hi. I’m the ABRANTYIE DIGITAL assistant. I can tell you what Piersalle builds, help you work out what your business needs, or explain how to start a project.";

  function escapeHtml(v) {
    return String(v || "").replace(/[&<>"']/g, c => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[c]));
  }
  function renderMessage(role, content) {
    const row = document.createElement("div");
    row.className = "ad-chat-row " + role;
    const bubble = document.createElement("div");
    bubble.className = "ad-chat-bubble";
    bubble.innerHTML = escapeHtml(content).replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1" target="_blank" rel="noopener noreferrer">$1</a>').replace(/\n/g, "<br>");
    row.appendChild(bubble);
    messagesEl.appendChild(row);
  }
  function render() {
    messagesEl.innerHTML = "";
    messages.forEach(m => renderMessage(m.role, m.content));
    messagesEl.scrollTop = messagesEl.scrollHeight;
  }
  async function loadHistory() {
    if (historyLoaded || historyLoading) return;
    historyLoading = true;
    const status = root.querySelector(".ad-chat-status");
    const originalStatus = status.innerHTML;
    input.disabled = true;
    form.querySelector("button").disabled = true;
    status.innerHTML = "<span></span> Loading your conversation…";
    try {
      const response = await fetch(CHAT_ENDPOINT + "?sessionId=" + encodeURIComponent(sessionId), {
        method:"GET",
        headers:{"apikey":"sb_publishable_PLTDroAZJ0umLWZLUyzXyA_pAiMUQPg"}
      });
      const result = await response.json().catch(() => ({}));
      if (response.ok && Array.isArray(result.messages)) {
        messages = result.messages
          .filter(m => (m.role === "user" || m.role === "assistant") && typeof m.content === "string")
          .map(m => ({ role:m.role, content:m.content }));
        conversationClosed = result.closed === true;
      }
    } catch (_) {
      // Keep the chat usable even if history cannot be fetched.
    } finally {
      if (!messages.length) messages = [{ role:"assistant", content:welcomeMessage }];
      historyLoaded = true;
      historyLoading = false;
      input.disabled = busy;
      form.querySelector("button").disabled = busy;
      status.innerHTML = conversationClosed ? "<span></span> This conversation has ended. Use the project enquiry form to contact us." : originalStatus;
      suggestions.hidden = conversationClosed || messages.some(m => m.role === "user");
      render();
      if (conversationClosed) {
        input.placeholder = "This conversation has ended";
        input.disabled = true;
        form.querySelector("button").disabled = true;
      }
    }
  }
  function setOpen(open) {
    panel.hidden = !open;
    panel.style.display = open ? "flex" : "none";
    panel.setAttribute("aria-hidden", String(!open));
    launch.setAttribute("aria-expanded", String(open));
    if (open) {
      input.focus();
      if (!historyLoaded) loadHistory();
    }
  }
  function setBusy(state) {
    busy = state;
    input.disabled = state || conversationClosed;
    form.querySelector("button").disabled = state || conversationClosed;
    root.classList.toggle("is-busy", state);
  }
  async function send(text) {
    text = String(text || "").trim();
    if (!text || busy || conversationClosed) return;
    suggestions.hidden = true;
    messages.push({ role:"user", content:text });
    render();
    setBusy(true);
    const thinking = document.createElement("div");
    thinking.className = "ad-chat-row assistant";
    thinking.innerHTML = '<div class="ad-chat-bubble ad-chat-thinking"><i></i><i></i><i></i></div>';
    messagesEl.appendChild(thinking);
    messagesEl.scrollTop = messagesEl.scrollHeight;
    try {
      const history = messages.slice(-16);
      const response = await fetch(CHAT_ENDPOINT, {
        method:"POST",
        headers:{"Content-Type":"application/json","apikey":"sb_publishable_PLTDroAZJ0umLWZLUyzXyA_pAiMUQPg"},
        body:JSON.stringify({ sessionId, pagePath:location.pathname, messages:history })
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        if (response.status === 410 && result.closed) {
          conversationClosed = true;
          messages.push({ role:"assistant", content:result.error || "This conversation has ended. Please use the project enquiry form to contact us." });
        } else throw new Error(result.error || "The assistant is unavailable right now.");
      } else {
        messages.push({ role:"assistant", content:String(result.message || "I could not generate a response.") });
        if (result.closed === true) conversationClosed = true;
      }
    } catch (error) {
      messages.push({ role:"assistant", content:error.message || "I could not respond right now. Please try again." });
    } finally {
      thinking.remove();
      setBusy(false);
      render();
      if (conversationClosed) {
        root.querySelector(".ad-chat-status").innerHTML = "<span></span> This conversation has ended. Use the project enquiry form to contact us.";
        input.placeholder = "This conversation has ended";
      } else input.focus();
    }
  }
  panel.style.display = "none";
  panel.setAttribute("aria-hidden", "true");
  launch.setAttribute("aria-expanded", "false");
  launch.addEventListener("click", () => setOpen(panel.hidden || panel.style.display === "none"));
  close.addEventListener("click", () => setOpen(false));
  form.addEventListener("submit", e => { e.preventDefault(); const value=input.value; input.value=""; send(value); });
  input.addEventListener("keydown", e => {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); form.requestSubmit(); }
  });
  root.querySelectorAll("[data-chat-suggest]").forEach(btn => btn.addEventListener("click", () => send(btn.dataset.chatSuggest)));
})();