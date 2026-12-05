const API_CHAT_URL = "http://127.0.0.1:5001/api/chat";
const STORAGE_USERS_KEY = "nutribudget_users_v1";
const STORAGE_REMEMBER_KEY = "nutribudget_remembered_v1";

const EMAILJS_PUBLIC_KEY = "sGwboPIanul77c7_6";
const EMAILJS_SERVICE_ID = "service_r89wouk";
const EMAILJS_TEMPLATE_ID = "template_dk6p24v";

if (window.emailjs && EMAILJS_PUBLIC_KEY) {
  emailjs.init({ publicKey: EMAILJS_PUBLIC_KEY });
}

const loginScreen = document.getElementById("login-screen");
const chatScreen = document.getElementById("chat-screen");

const authHeading = document.getElementById("auth-heading");
const authNotice = document.getElementById("auth-notice");
const tabLogin = document.getElementById("tab-login");
const tabRegister = document.getElementById("tab-register");

const loginForm = document.getElementById("login-form");
const loginIdentifier = document.getElementById("login-identifier");
const loginPassword = document.getElementById("login-password");
const rememberAccount = document.getElementById("remember-account");
const openForgotBtn = document.getElementById("open-forgot-btn");

const registerForm = document.getElementById("register-form");
const regMethod = document.getElementById("reg-method");
const regUsername = document.getElementById("reg-username");
const regGmailGroup = document.getElementById("reg-gmail-group");
const regGmail = document.getElementById("reg-gmail");
const sendRegCodeBtn = document.getElementById("send-reg-code-btn");
const regOtpGroup = document.getElementById("reg-otp-group");
const regOtp = document.getElementById("reg-otp");
const regPassword = document.getElementById("reg-password");

const forgotForm = document.getElementById("forgot-form");
const forgotGmail = document.getElementById("forgot-gmail");
const sendResetCodeBtn = document.getElementById("send-reset-code-btn");
const forgotOtp = document.getElementById("forgot-otp");
const forgotNewPassword = document.getElementById("forgot-new-password");
const backToLoginBtn = document.getElementById("back-to-login-btn");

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
let issuedRegOtp = "";
let issuedResetOtp = "";

function getSavedUsers() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_USERS_KEY) || "[]");
  } catch {
    return [];
  }
}

function saveUsers(users) {
  localStorage.setItem(STORAGE_USERS_KEY, JSON.stringify(users));
}

function showNotice(message, isError = false) {
  authNotice.textContent = message;
  authNotice.classList.remove("hidden");
  authNotice.classList.toggle("error", isError);
}

function hideNotice() {
  authNotice.textContent = "";
  authNotice.classList.add("hidden");
  authNotice.classList.remove("error");
}

function switchAuthMode(mode) {
  hideNotice();
  loginForm.classList.add("hidden");
  registerForm.classList.add("hidden");
  forgotForm.classList.add("hidden");
  tabLogin.classList.remove("active");
  tabRegister.classList.remove("active");

  if (mode === "login") {
    authHeading.textContent = "Đăng nhập hệ thống";
    tabLogin.classList.add("active");
    loginForm.classList.remove("hidden");
  } else if (mode === "register") {
    authHeading.textContent = "Đăng ký tài khoản";
    tabRegister.classList.add("active");
    registerForm.classList.remove("hidden");
  } else if (mode === "forgot") {
    authHeading.textContent = "Quên mật khẩu";
    forgotForm.classList.remove("hidden");
  }
}

function generateSixDigitCode() {
  return String(Math.floor(100000 + Math.random() * 900000));
}

async function sendRealOtpEmail(targetEmail, otpCode, purposeText) {
  if (!window.emailjs || !EMAILJS_PUBLIC_KEY || !EMAILJS_TEMPLATE_ID) {
    throw new Error("Missing EmailJS config");
  }

  await emailjs.send(EMAILJS_SERVICE_ID, EMAILJS_TEMPLATE_ID, {
    to_email: targetEmail,
    email: targetEmail,
    otp_code: otpCode,
    passcode: otpCode,
    purpose: purposeText,
  });
}

function enterChatWithUser(username) {
  const displayName = (username || "bonpro").split("@")[0];
  avatarCircle.textContent = makeInitials(displayName);
  userBadge.textContent = displayName;
  heroTitleText.textContent = `What would you like to know, ${displayName}?`;

  loginScreen.classList.add("hidden");
  chatScreen.classList.remove("hidden");
}

// Tự động điền thông tin tài khoản đã ghi nhớ
(function loadRememberedAccount() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_REMEMBER_KEY) || "null");
    if (saved && saved.identifier) {
      loginIdentifier.value = saved.identifier;
      loginPassword.value = saved.password || "";
      rememberAccount.checked = true;
    }
  } catch {
    // Bỏ qua nếu dữ liệu lưu trữ không hợp lệ
  }
})();

tabLogin.addEventListener("click", () => switchAuthMode("login"));
tabRegister.addEventListener("click", () => switchAuthMode("register"));
openForgotBtn.addEventListener("click", () => {
  if (loginIdentifier.value.includes("@")) {
    forgotGmail.value = loginIdentifier.value.trim();
  }
  switchAuthMode("forgot");
});
backToLoginBtn.addEventListener("click", () => switchAuthMode("login"));

regMethod.addEventListener("change", () => {
  const useGmail = regMethod.value === "gmail";
  regGmailGroup.classList.toggle("hidden", !useGmail);
  regOtpGroup.classList.toggle("hidden", !useGmail);
  regGmail.required = useGmail;
  regOtp.required = useGmail;
});

sendRegCodeBtn.addEventListener("click", async () => {
  const email = (regGmail.value || "").trim().toLowerCase();
  if (!email || !email.includes("@")) {
    showNotice("Vui lòng nhập địa chỉ Gmail hợp lệ trước khi gửi mã.", true);
    return;
  }

  issuedRegOtp = generateSixDigitCode();
  regOtpGroup.classList.remove("hidden");
  sendRegCodeBtn.disabled = true;
  sendRegCodeBtn.textContent = "Đang gửi...";

  try {
    await sendRealOtpEmail(email, issuedRegOtp, "Đăng ký tài khoản NutriBudget AI");
    showNotice(`Đã gửi mã xác nhận tới Gmail ${email}. Vui lòng kiểm tra hộp thư (cả mục Spam/Quảng cáo).`);
  } catch (err) {
    console.error("EmailJS Error:", err);
    showNotice("Không gửi được email qua EmailJS. Hãy kiểm tra lại To Email trên template và Console (F12).", true);
  } finally {
    sendRegCodeBtn.disabled = false;
    sendRegCodeBtn.textContent = "Gửi mã";
  }
});

registerForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const method = regMethod.value;
  const username = (regUsername.value || "").trim();
  const gmail = (regGmail.value || "").trim().toLowerCase();
  const otp = (regOtp.value || "").trim();
  const password = regPassword.value || "";

  if (!username || password.length < 4) {
    showNotice("Tên người dùng không được trống và mật khẩu tối thiểu 4 ký tự.", true);
    return;
  }

  if (method === "gmail") {
    if (!gmail || !gmail.includes("@")) {
      showNotice("Vui lòng nhập Gmail để đăng ký.", true);
      return;
    }
    if (!issuedRegOtp || otp !== issuedRegOtp) {
      showNotice("Mã xác nhận Gmail chưa đúng. Hãy bấm Gửi mã và nhập đúng 6 số từ hộp thư.", true);
      return;
    }
  }

  const users = getSavedUsers();
  const existingIdx = users.findIndex(
    (u) =>
      u.username.toLowerCase() === username.toLowerCase() ||
      (gmail && u.gmail && u.gmail.toLowerCase() === gmail)
  );

  const newUser = {
    username,
    gmail: method === "gmail" ? gmail : "",
    password,
    method,
  };

  if (existingIdx >= 0) {
    users[existingIdx] = newUser;
  } else {
    users.push(newUser);
  }

  saveUsers(users);
  localStorage.setItem(
    STORAGE_REMEMBER_KEY,
    JSON.stringify({ identifier: method === "gmail" ? gmail : username, password })
  );

  issuedRegOtp = "";
  enterChatWithUser(username);
});

loginForm.addEventListener("submit", (e) => {
  e.preventDefault();
  hideNotice();

  const identifier = (loginIdentifier.value || "").trim();
  const password = loginPassword.value || "";
  if (!identifier || !password) return;

  const users = getSavedUsers();
  const matched = users.find(
    (u) =>
      u.username.toLowerCase() === identifier.toLowerCase() ||
      (u.gmail && u.gmail.toLowerCase() === identifier.toLowerCase())
  );

  if (!matched) {
    showNotice(
      "Tài khoản chưa có! Vui lòng đăng ký tài khoản trước khi đăng nhập.",
      true
    );
    return;
  }

  if (matched.password !== password) {
    showNotice(
      "Sai mật khẩu! Hãy kiểm tra lại hoặc bấm 'Quên mật khẩu?' để đặt lại qua Gmail.",
      true
    );
    return;
  }

  if (rememberAccount.checked) {
    localStorage.setItem(
      STORAGE_REMEMBER_KEY,
      JSON.stringify({ identifier, password })
    );
  } else {
    localStorage.removeItem(STORAGE_REMEMBER_KEY);
  }

  enterChatWithUser(matched.username);
});

sendResetCodeBtn.addEventListener("click", async () => {
  const email = (forgotGmail.value || "").trim().toLowerCase();
  if (!email || !email.includes("@")) {
    showNotice("Vui lòng nhập địa chỉ Gmail để nhận mã xác nhận.", true);
    return;
  }

  const users = getSavedUsers();
  const account = users.find((u) => u.gmail && u.gmail.toLowerCase() === email);
  if (!account) {
    showNotice("Không tìm thấy tài khoản gắn với Gmail này. Hãy đăng ký bằng Gmail trước.", true);
    return;
  }

  issuedResetOtp = generateSixDigitCode();
  sendResetCodeBtn.disabled = true;
  sendResetCodeBtn.textContent = "Đang gửi...";

  try {
    await sendRealOtpEmail(email, issuedResetOtp, "Khôi phục mật khẩu NutriBudget AI");
    showNotice(`Đã gửi mã xác nhận đặt lại mật khẩu tới Gmail ${email}. Vui lòng kiểm tra hộp thư.`);
  } catch (err) {
    console.error("EmailJS Error:", err);
    showNotice("Không gửi được email qua EmailJS. Hãy kiểm tra lại To Email trên template và Console (F12).", true);
  } finally {
    sendResetCodeBtn.disabled = false;
    sendResetCodeBtn.textContent = "Gửi mã";
  }
});

forgotForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const email = (forgotGmail.value || "").trim().toLowerCase();
  const otp = (forgotOtp.value || "").trim();
  const newPass = forgotNewPassword.value || "";

  const users = getSavedUsers();
  const idx = users.findIndex((u) => u.gmail && u.gmail.toLowerCase() === email);
  if (idx < 0) {
    showNotice("Gmail này chưa được đăng ký tài khoản.", true);
    return;
  }

  if (!issuedResetOtp || otp !== issuedResetOtp) {
    showNotice("Mã xác nhận không khớp. Vui lòng kiểm tra lại mã 6 số.", true);
    return;
  }

  if (newPass.length < 4) {
    showNotice("Mật khẩu mới phải có tối thiểu 4 ký tự.", true);
    return;
  }

  users[idx].password = newPass;
  saveUsers(users);
  localStorage.setItem(
    STORAGE_REMEMBER_KEY,
    JSON.stringify({ identifier: email, password: newPass })
  );

  issuedResetOtp = "";
  forgotOtp.value = "";
  forgotNewPassword.value = "";
  loginIdentifier.value = email;
  loginPassword.value = newPass;
  switchAuthMode("login");
  showNotice("Đã cập nhật mật khẩu mới và ghi nhớ tài khoản. Bạn có thể đăng nhập ngay.");
});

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

logoutBtn.addEventListener("click", () => {
  chatScreen.classList.add("hidden");
  loginScreen.classList.remove("hidden");
  switchAuthMode("login");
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
