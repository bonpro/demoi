const API_CHAT_URL = "http://127.0.0.1:5001/api/chat";

const loginScreen = document.getElementById("login-screen");
const chatScreen = document.getElementById("chat-screen");
const loginForm = document.getElementById("login-form");
const usernameInput = document.getElementById("username");

const avatarCircle = document.getElementById("avatar-circle");
const userBadge = document.getElementById("user-badge");
const heroTitleText = document.getElementById("hero-title-text");
const logoutBtn = document.getElementById("logout-btn");

const chatForm = document.getElementById("chat-form");
const promptInput = document.getElementById("prompt-input");
const messagesList = document.getElementById("messages-list");
const feedScroll = document.querySelector(".chat-feed-scroll");
const clearBtn = document.getElementById("clear-btn");

const composerWrap = document.querySelector(".composer-wrap");
const plusBtn = document.getElementById("plus-btn");
const plusMenu = document.getElementById("plus-menu");
const pickImageBtn = document.getElementById("pick-image-btn");
const pickFileBtn = document.getElementById("pick-file-btn");
const imagePicker = document.getElementById("image-picker");
const filePicker = document.getElementById("file-picker");
const attachmentsPreview = document.getElementById("attachments-preview");

let pendingAttachments = [];

function makeInitials(name) {
  const clean = (name || "BP").replace(/[^a-zA-ZÀ-ỹ0-9\s]/g, " ").trim();
  if (!clean) return "BP";
  const parts = clean.split(/\s+/);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }
  return clean.slice(0, 2).toUpperCase();
}

function renderAttachmentPreview() {
  if (!pendingAttachments.length) {
    attachmentsPreview.innerHTML = "";
    attachmentsPreview.classList.add("hidden");
    return;
  }

  attachmentsPreview.classList.remove("hidden");
  attachmentsPreview.innerHTML = "";

  pendingAttachments.forEach((item, idx) => {
    const chip = document.createElement("div");
    chip.className = "preview-item";

    if (item.isImage && item.previewUrl) {
      const img = document.createElement("img");
      img.src = item.previewUrl;
      img.alt = item.name;
      chip.appendChild(img);
    }

    const label = document.createElement("span");
    label.textContent = item.name;
    chip.appendChild(label);

    const removeBtn = document.createElement("button");
    removeBtn.type = "button";
    removeBtn.className = "preview-remove";
    removeBtn.textContent = "×";
    removeBtn.title = "Gỡ tệp";
    removeBtn.addEventListener("click", () => {
      pendingAttachments.splice(idx, 1);
      renderAttachmentPreview();
    });

    chip.appendChild(removeBtn);
    attachmentsPreview.appendChild(chip);
  });
}

function appendChatMessage(role, text, attachments = []) {
  const bubble = document.createElement("div");
  bubble.className = `msg-bubble ${role}`;

  if (text) {
    const textNode = document.createElement("div");
    textNode.textContent = text;
    bubble.appendChild(textNode);
  }

  if (attachments.length > 0) {
    const attBox = document.createElement("div");
    attBox.className = "msg-attachments";

    attachments.forEach((att) => {
      if (att.isImage && att.previewUrl) {
        const img = document.createElement("img");
        img.src = att.previewUrl;
        img.alt = att.name;
        attBox.appendChild(img);
      } else {
        const tag = document.createElement("span");
        tag.className = "file-chip-tag";
        tag.textContent = `📎 ${att.name}`;
        attBox.appendChild(tag);
      }
    });

    bubble.appendChild(attBox);
  }

  messagesList.appendChild(bubble);
  if (feedScroll) {
    feedScroll.scrollTop = feedScroll.scrollHeight;
  }
}

async function handleSendQuestion(question, attachments = []) {
  const displayText = question || (attachments.length ? "Đã gửi tệp đính kèm" : "");
  appendChatMessage("user", displayText, attachments);

  const payloadMessage = attachments.length
    ? `${question || "Phân tích tệp đính kèm"} [Tệp: ${attachments.map((a) => a.name).join(", ")}]`
    : question;

  try {
    const res = await fetch(API_CHAT_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: payloadMessage }),
    });
    if (!res.ok) throw new Error("API error");
    const data = await res.json();
    appendChatMessage("bot", data.reply || getOfflineBotReply(question, attachments));
  } catch {
    appendChatMessage("bot", getOfflineBotReply(question, attachments));
  }
}

function queueFiles(fileList, forceImage = false) {
  const files = Array.from(fileList || []);
  files.forEach((file) => {
    const isImage = forceImage || file.type.startsWith("image/");
    const previewUrl = isImage ? URL.createObjectURL(file) : "";
    const fileName = file.name || (isImage ? "anh-dan.png" : "tep-dinh-kem");
    pendingAttachments.push({
      name: fileName,
      isImage,
      previewUrl,
    });
  });
  renderAttachmentPreview();
}

plusBtn.addEventListener("click", (e) => {
  e.stopPropagation();
  plusMenu.classList.toggle("hidden");
});

pickImageBtn.addEventListener("click", () => {
  plusMenu.classList.add("hidden");
  imagePicker.click();
});

pickFileBtn.addEventListener("click", () => {
  plusMenu.classList.add("hidden");
  filePicker.click();
});

imagePicker.addEventListener("change", (e) => {
  queueFiles(e.target.files, true);
  imagePicker.value = "";
});

filePicker.addEventListener("change", (e) => {
  queueFiles(e.target.files, false);
  filePicker.value = "";
});

// Cho phép dán ảnh trực tiếp bằng Ctrl + V
promptInput.addEventListener("paste", (e) => {
  const items = Array.from(e.clipboardData?.items || []);
  const imageFiles = items
    .filter((it) => it.kind === "file" && it.type.startsWith("image/"))
    .map((it) => it.getAsFile())
    .filter(Boolean);
  if (imageFiles.length > 0) {
    queueFiles(imageFiles, true);
  }
});

// Cho phép kéo thả ảnh hoặc file vào khung chat
if (composerWrap) {
  ["dragenter", "dragover"].forEach((ev) => {
    composerWrap.addEventListener(ev, (e) => {
      e.preventDefault();
      composerWrap.classList.add("drag-over");
    });
  });

  ["dragleave", "drop"].forEach((ev) => {
    composerWrap.addEventListener(ev, (e) => {
      e.preventDefault();
      composerWrap.classList.remove("drag-over");
    });
  });

  composerWrap.addEventListener("drop", (e) => {
    const dropped = e.dataTransfer?.files;
    if (dropped && dropped.length > 0) {
      queueFiles(dropped, false);
    }
  });
}

document.addEventListener("click", (e) => {
  if (!plusMenu.classList.contains("hidden") && !plusMenu.contains(e.target) && e.target !== plusBtn) {
    plusMenu.classList.add("hidden");
  }
});

loginForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const rawName = (usernameInput.value || "").trim() || "bonpro";
  const displayName = rawName.split("@")[0];

  avatarCircle.textContent = makeInitials(displayName);
  userBadge.textContent = displayName;
  heroTitleText.textContent = `What would you like to know, ${displayName}?`;

  loginScreen.classList.add("hidden");
  chatScreen.classList.remove("hidden");
});

logoutBtn.addEventListener("click", () => {
  chatScreen.classList.add("hidden");
  loginScreen.classList.remove("hidden");
});

chatForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const text = (promptInput.value || "").trim();
  const sentAttachments = [...pendingAttachments];
  if (!text && !sentAttachments.length) return;

  promptInput.value = "";
  pendingAttachments = [];
  renderAttachmentPreview();
  handleSendQuestion(text, sentAttachments);
});

promptInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && !e.shiftKey) {
    e.preventDefault();
    chatForm.requestSubmit();
  }
});

clearBtn.addEventListener("click", () => {
  messagesList.innerHTML = "";
});

document.querySelectorAll(".tilt-3d").forEach((el) => {
  const maxTilt = Number(el.getAttribute("data-tilt-max")) || 8;

  el.addEventListener("pointermove", (e) => {
    if (e.pointerType === "touch") return;
    const rect = el.getBoundingClientRect();
    if (!rect.width || !rect.height) return;

    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    const ry = (px - 0.5) * 2 * maxTilt;
    const rx = -(py - 0.5) * 2 * maxTilt;

    el.classList.add("is-tilting");
    el.style.setProperty("--rx", `${rx.toFixed(2)}deg`);
    el.style.setProperty("--ry", `${ry.toFixed(2)}deg`);
    el.style.setProperty("--mx", `${(px * 100).toFixed(1)}%`);
    el.style.setProperty("--my", `${(py * 100).toFixed(1)}%`);
  });

  el.addEventListener("pointerleave", () => {
    el.classList.remove("is-tilting");
    el.style.setProperty("--rx", "0deg");
    el.style.setProperty("--ry", "0deg");
    el.style.setProperty("--mx", "50%");
    el.style.setProperty("--my", "50%");
  });
});