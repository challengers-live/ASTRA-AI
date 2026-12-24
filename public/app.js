const $ = (id) => document.getElementById(id);
const KEY_NAME = "astra_access_key";
const THREAD_NAME = "astra_thread_id";
let mode = "general";
let thread = localStorage.getItem(THREAD_NAME) || "astra-main";
localStorage.setItem(THREAD_NAME, thread);
let messages = [];

function key() { return localStorage.getItem(KEY_NAME) || ""; }
function setStatus(text, ok=false) {
  $("statusText").textContent = text;
  $("statusText").previousElementSibling.style.background = ok ? "#57d69b" : "#d2a34f";
}
async function api(path, options={}) {
  const headers = { "Content-Type": "application/json", "X-ASTRA-KEY": key(), ...(options.headers || {}) };
  const response = await fetch(path, { ...options, headers });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || `Request failed (${response.status})`);
  return data;
}
function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
}
function render() {
  $("messages").innerHTML = messages.map(m => `
    <div class="message ${m.role === "user" ? "user" : ""}">
      <div class="avatar">${m.role === "user" ? "Y" : "✦"}</div>
      <div class="bubble">${escapeHtml(m.content)}</div>
    </div>`).join("");
  $("welcome").classList.toggle("hidden", messages.length > 0);
  $("chatArea").scrollTop = $("chatArea").scrollHeight;
}
async function loadHistory() {
  if (!key()) return;
  try {
    const data = await api(`/api/history?thread=${encodeURIComponent(thread)}`);
    messages = data.messages || [];
    render(); setStatus("Connected", true);
  } catch (e) {
    setStatus("Needs setup");
    if (e.message.includes("Access denied")) openSettings();
  }
}
function openSettings() {
  $("accessKey").value = key();
  $("settingsDialog").showModal();
}
function setMode(next) {
  mode = next;
  const titles = {general:"AI Assistant",coding:"Coding Assistant",research:"Research Assistant"};
  $("modeTitle").textContent = titles[mode] || "AI Assistant";
  document.querySelectorAll("[data-mode]").forEach(b => b.classList.toggle("active", b.dataset.mode === mode));
  $("imagePanel").classList.add("hidden");
  $("prompt").placeholder = mode === "coding" ? "Ask ASTRA to write or debug code..." : mode === "research" ? "Ask ASTRA to structure a research brief..." : "Message ASTRA AI...";
}
async function sendMessage(text) {
  const content = (text || $("prompt").value).trim();
  if (!content) return;
  if (!key()) { openSettings(); return; }
  $("prompt").value = "";
  messages.push({role:"user",content}); render();
  const wait = {role:"assistant",content:"ASTRA is thinking…"};
  messages.push(wait); render();
  $("sendBtn").disabled = true;
  try {
    const data = await api("/api/chat", {method:"POST", body:JSON.stringify({message:content,thread,mode})});
    wait.content = data.answer || "No response received.";
    setStatus("Connected", true);
  } catch (e) {
    wait.content = "Error: " + e.message;
    setStatus("Error");
  } finally {
    $("sendBtn").disabled = false; render();
  }
}
async function generateImage() {
  const prompt = $("imagePrompt").value.trim();
  if (!prompt) return;
  if (!key()) { openSettings(); return; }
  $("generateImage").disabled = true; $("generateImage").textContent = "Generating…";
  try {
    const data = await api("/api/image", {method:"POST",body:JSON.stringify({prompt})});
    messages.push({role:"assistant",content:"Image created for: " + prompt});
    render();
    const img = document.createElement("img");
    img.src = "data:image/png;base64," + data.image;
    img.alt = prompt;
    const last = $("messages").lastElementChild?.querySelector(".bubble");
    if (last) last.appendChild(img);
  } catch(e) {
    alert("Image generation failed: " + e.message);
  } finally {
    $("generateImage").disabled = false; $("generateImage").textContent = "Generate image ✦";
  }
}
$("sendBtn").addEventListener("click", () => sendMessage());
$("prompt").addEventListener("keydown", e => { if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();sendMessage();}});
$("newChat").addEventListener("click", () => {
  thread = crypto.randomUUID(); localStorage.setItem(THREAD_NAME,thread); messages=[]; render();
  $("sidebar").classList.remove("open");
});
document.querySelectorAll("[data-mode]").forEach(b => b.addEventListener("click",()=>setMode(b.dataset.mode)));
document.querySelectorAll("[data-prompt]").forEach(b=>b.addEventListener("click",()=>sendMessage(b.dataset.prompt)));
$("imageMode").addEventListener("click",()=>{$("imagePanel").classList.toggle("hidden");$("imagePrompt").focus();$("sidebar").classList.remove("open");});
$("generateImage").addEventListener("click",generateImage);
$("settingsBtn").addEventListener("click",openSettings);
$("saveKey").addEventListener("click",async()=>{
  const value=$("accessKey").value.trim();
  if(!value){$("settingsMessage").textContent="Enter your access key.";return;}
  localStorage.setItem(KEY_NAME,value);
  try{
    await api("/api/health");
    $("settingsMessage").textContent="Connected successfully!";
    setStatus("Connected",true);
    setTimeout(()=>$("settingsDialog").close(),700);
    await loadHistory();
  }catch(e){
    $("settingsMessage").textContent=e.message;
    setStatus("Not connected");
  }
});
$("menuBtn").addEventListener("click",()=>$("sidebar").classList.toggle("open"));
if("serviceWorker" in navigator) window.addEventListener("load",()=>navigator.serviceWorker.register("/sw.js").catch(()=>{}));
if(key()) loadHistory(); else {setStatus("Setup required"); setTimeout(openSettings,500);}
