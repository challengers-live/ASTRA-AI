const $=id=>document.getElementById(id);
const THREAD_NAME='astra_thread_id',THREADS_NAME='astra_threads',THEME_NAME='astra_theme';
function uniqueThreadId(){
  const ids=new Set(getThreads().map(item=>item.id));
  let id;
  do {
    id=globalThis.crypto?.randomUUID?.()||
      `astra-${Date.now().toString(36)}-${Math.random().toString(36).slice(2,12)}`;
  } while(ids.has(id));
  return id;
}
let thread=uniqueThreadId(),messages=[],busy=false,mode='general',attachedText='',thinkEnabled=false;
const greetings=[
  'Hello! How can I help you today?',
  'Welcome to ASTRA AI.',
  'Ready to explore something new?',
  "What's on your mind today?",
  'Your AI assistant is ready.',
  "Let's make something amazing.",
  'What would you like to discover?'
];
function setGreeting(){
  const title=$('greetingTitle');
  if(!title)return;
  let previous='';
  try{previous=sessionStorage.getItem('astra_last_greeting')||''}catch{}
  const choices=greetings.filter(item=>item!==previous);
  const greeting=choices[Math.floor(Math.random()*choices.length)]||greetings[0];
  title.textContent=greeting;
  try{sessionStorage.setItem('astra_last_greeting',greeting)}catch{}
}
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function getThreads(){try{return JSON.parse(localStorage.getItem(THREADS_NAME)||'[]')}catch{return []}}
function saveThread(title){let a=getThreads().filter(x=>x.id!==thread);a.unshift({id:thread,title:(title||'New chat').slice(0,75),updated:Date.now()});localStorage.setItem(THREADS_NAME,JSON.stringify(a.slice(0,60)));renderHistory()}
function setStatus(s,ok=false){$('statusText').textContent=s;$('status').querySelector('i').style.background=ok?'#10a37f':'#d9a441'}
async function api(path,opts={}){
  let response;
  try{
    response=await fetch(path,{...opts,headers:{'Content-Type':'application/json',...(opts.headers||{})}});
  }catch(error){
    throw new Error('Server se connection nahi ho pa raha. Internet, Worker URL aur /api route check karein.');
  }
  const data=await response.json().catch(()=>({}));
  if(!response.ok)throw Error(data.error||`Server error (${response.status})`);
  return data;
}
function md(s){let t=esc(s);t=t.replace(/```([\w-]*)\n?([\s\S]*?)```/g,(_,l,c)=>`<pre><code>${c.trim()}</code></pre>`);t=t.replace(/`([^`]+)`/g,'<code>$1</code>').replace(/\*\*(.*?)\*\*/g,'<strong>$1</strong>').replace(/\*(.*?)\*/g,'<em>$1</em>').replace(/^### (.*)$/gm,'<strong>$1</strong>').replace(/^## (.*)$/gm,'<strong>$1</strong>').replace(/^# (.*)$/gm,'<strong>$1</strong>');return t.split(/\n{2,}/).map(p=>`<p>${p.replace(/\n/g,'<br>')}</p>`).join('')}
function render(){
  const scroller=$('conversation');
  const follow=!scroller||scroller.scrollHeight-scroller.scrollTop-scroller.clientHeight<140;
  const host=$('messages');
  host.innerHTML=messages.map((m,i)=>`<article class="message ${m.role}">
    <div class="avatar ${m.role==='assistant'?'astra-avatar':''}">${m.role==='user'?'U':'<img src="/astra-logo.png" alt="ASTRA AI">'} </div>
    <div class="message-body">${m.pending?'<div class="thinking-state"><span class="thinking-label">ASTRA is thinking</span><span class="thinking-dots"><i></i><i></i><i></i></span></div>':md(m.content)}
    ${m.role==='assistant'&&!m.pending?`<div class="message-actions"><button data-copy="${i}" type="button">Copy</button><button data-regenerate="${i}" type="button">Regenerate</button></div>`:''}</div>
  </article>`).join('');
  $('welcome').classList.toggle('hidden',messages.length>0);
  host.querySelectorAll('[data-copy]').forEach(button=>button.onclick=async()=>{
    try{await navigator.clipboard.writeText(messages[+button.dataset.copy].content);setStatus('Copied to clipboard',true)}
    catch{setStatus('Clipboard permission unavailable')}
  });
  host.querySelectorAll('[data-regenerate]').forEach(button=>button.onclick=()=>regenerate(+button.dataset.regenerate));
  if(follow)requestAnimationFrame(()=>{scroller.scrollTop=scroller.scrollHeight});
}
function renderHistory(filter=''){let list=getThreads().filter(x=>x.title.toLowerCase().includes(filter.toLowerCase()));$('historyList').innerHTML=list.map(x=>`<button class="history-item ${x.id===thread?'current':''}" data-thread="${esc(x.id)}" title="${esc(x.title)}">${esc(x.title)}</button>`).join('')||'<div class="section-label">No conversations yet</div>';$('historyList').querySelectorAll('[data-thread]').forEach(b=>b.onclick=()=>openThread(b.dataset.thread))}
function newChat(){thread=uniqueThreadId();localStorage.setItem(THREAD_NAME,thread);messages=[];attachedText='';$('attachmentPreview').classList.add('hidden');setGreeting();render();saveThread('New chat');showPage('chat');$('prompt').focus()}
function showPage(p){$('scrim').classList.remove('show');document.querySelectorAll('.view').forEach(x=>x.classList.add('hidden'));$(p+'Page').classList.remove('hidden');document.querySelectorAll('[data-page]').forEach(x=>x.classList.toggle('active',x.dataset.page===p));$('sidebar').classList.remove('open');$('scrim').classList.remove('show')}
function openSettings(){$('settingsDialog').showModal()}
async function loadHistory(){try{let d=await api(`/api/history?thread=${encodeURIComponent(thread)}`);messages=(d.messages||[]).map(x=>({role:x.role,content:x.content}));render();setStatus('Connected',true)}catch(e){setStatus('Connection issue')}}
async function sendMessage(value){if(busy)return;let text=(value??$('prompt').value).trim();if(!text)return;if(attachedText)text+=`\n\n[Attached file content]\n${attachedText}`;$('prompt').value='';attachedText='';$('attachmentPreview').classList.add('hidden');showPage('chat');messages.push({role:'user',content:text});saveThread(text);messages.push({role:'assistant',content:'',pending:true});render();requestAnimationFrame(()=>{$('conversation').scrollTop=$('conversation').scrollHeight});busy=true;$('sendBtn').disabled=true;$('sendBtn').setAttribute('aria-label','ASTRA is replying');$('thinkBtn').disabled=true;document.body.classList.add('ai-busy');try{let d=await api('/api/chat',{method:'POST',body:JSON.stringify({message:text,thread,mode:thinkEnabled?'research':mode})});messages[messages.length-1]={role:'assistant',content:d.answer||'No response received.'};setStatus('Connected',true)}catch(e){messages[messages.length-1]={role:'assistant',content:`I couldn't complete that request: ${e.message}`};setStatus('Connection issue')}finally{busy=false;$('sendBtn').disabled=false;$('sendBtn').setAttribute('aria-label','Send message');$('thinkBtn').disabled=false;document.body.classList.remove('ai-busy');render()}}
async function regenerate(i){let u=i-1;while(u>=0&&messages[u].role!=='user')u--;if(u<0)return;let q=messages[u].content;messages=messages.slice(0,u);render();await sendMessage(q)}
async function openThread(id){thread=id;localStorage.setItem(THREAD_NAME,id);messages=[];renderHistory();showPage('chat');await loadHistory()}
async function generateImage(){let p=$('imagePrompt').value.trim();if(!p)return;let b=$('generateImage');b.disabled=true;b.textContent='Generating…';try{let d=await api('/api/image',{method:'POST',body:JSON.stringify({prompt:p})});let img=document.createElement('img');img.src=`data:${d.mimeType||'image/png'};base64,${d.image}`;img.alt=p;$('imageResult').replaceChildren(img);setStatus('Connected',true)}catch(e){$('imageResult').innerHTML=`<div class="image-placeholder image-error"><span>!</span><b>Couldn't generate this image</b><small>${esc(e.message)}. Please try again later.</small></div>`;setStatus('Service issue')}finally{b.disabled=false;b.innerHTML='Generate image <span>↑</span>'}}
$('newChat').onclick=newChat;$('sendBtn').onclick=()=>sendMessage();$('prompt').addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();sendMessage()}});$('prompt').addEventListener('input',e=>{e.target.style.height='auto';e.target.style.height=Math.min(e.target.scrollHeight,180)+'px'});
document.querySelectorAll('[data-page]').forEach(b=>b.addEventListener('click',()=>showPage(b.dataset.page)));
document.querySelectorAll('[data-prompt]').forEach(b=>b.addEventListener('click',()=>sendMessage(b.dataset.prompt)));
$('menuBtn').onclick=()=>{$('sidebar').classList.toggle('open');$('scrim').classList.toggle('show')};$('scrim').onclick=()=>{$('sidebar').classList.remove('open');$('scrim').classList.remove('show')};$('collapseBtn').onclick=()=>document.body.classList.toggle('collapsed');$('settingsBtn').onclick=$('topSettings').onclick=openSettings;$('profileMenu').onclick=openSettings;$('generateImage').onclick=generateImage;
$('searchToggle').onclick=()=>{$('historySearch').classList.toggle('hidden');$('historySearch').focus()};$('historySearch').oninput=e=>renderHistory(e.target.value);
$('modeBtn').onclick=()=>{let modes=['general','coding','research'];mode=modes[(modes.indexOf(mode)+1)%modes.length];$('modeBtn').querySelector('span').textContent=mode[0].toUpperCase()+mode.slice(1)};
$('thinkBtn').onclick=()=>{
  thinkEnabled=!thinkEnabled;
  $('thinkBtn').classList.toggle('active',thinkEnabled);
  $('thinkBtn').setAttribute('aria-pressed',String(thinkEnabled));
  $('thinkBtn').querySelector('span').textContent=thinkEnabled?'Think ON':'Think';
  setStatus(thinkEnabled?'Think mode on (structured response)':'Think mode off',true);
};
$('modelButton').onclick=()=>setStatus('GLM Flash is the model configured by your server');
$('generateVideo').onclick=async()=>{
  const prompt=$('videoPrompt').value.trim();
  if(!prompt){$('videoStatus').textContent='Please describe the video first.';return}
  const button=$('generateVideo');button.disabled=true;button.textContent='Checking…';
  $('videoStatus').textContent='Checking configured video provider…';
  try{await api('/api/video',{method:'POST',body:JSON.stringify({prompt,duration:$('videoDuration').value})});}
  catch(error){$('videoStatus').textContent=error.message}
  finally{button.disabled=false;button.textContent='Check video generation'}
};
$('notifyDevice').onclick=async()=>{
  const target=$('automationStatus');
  if(!('Notification'in window)){target.textContent='Notifications are not supported in this browser.';return}
  const permission=await Notification.requestPermission();
  if(permission==='granted'){new Notification('ASTRA AI',{body:'Test notification is working.'});target.textContent='Test notification sent.'}
  else target.textContent='Notification permission was not granted.';
};
$('vibrateDevice').onclick=()=>{
  const ok=navigator.vibrate?.([120,60,120]);
  $('automationStatus').textContent=ok?'Device vibration triggered.':'Vibration is not supported by this browser/device.';
};
$('fullscreenDevice').onclick=async()=>{
  try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();$('automationStatus').textContent='Fullscreen setting updated.'}
  catch{$('automationStatus').textContent='Fullscreen is blocked by this browser or page context.'}
};
$('speakDevice').onclick=()=>{
  if(!('speechSynthesis'in window)){ $('automationStatus').textContent='Speech synthesis is not supported.';return}
  speechSynthesis.cancel();const utterance=new SpeechSynthesisUtterance('Hello! ASTRA AI device audio test.');
  speechSynthesis.speak(utterance);$('automationStatus').textContent='Playing test speech.';
};
$('attachBtn').onclick=()=>$('fileInput').click();$('fileInput').onchange=async e=>{let f=e.target.files[0];if(!f)return;if(f.size>100000){alert('Please choose a text file smaller than 100 KB.');return}attachedText=await f.text();$('attachmentPreview').innerHTML=`Attached: ${esc(f.name)} <button id="removeAttachment">Remove</button>`;$('attachmentPreview').classList.remove('hidden');$('removeAttachment').onclick=()=>{attachedText='';$('attachmentPreview').classList.add('hidden')};e.target.value=''};
$('voiceBtn').onclick=()=>{let SR=window.SpeechRecognition||window.webkitSpeechRecognition;if(!SR){alert('Voice input is not supported by this browser.');return}let r=new SR();r.lang='hi-IN';r.onresult=e=>{$('prompt').value+=e.results[0][0].transcript;$('prompt').dispatchEvent(new Event('input'));$('prompt').focus()};r.onerror=()=>setStatus('Voice input unavailable');r.start()};
document.querySelectorAll('[data-theme]').forEach(b=>b.onclick=()=>setTheme(b.dataset.theme));function setTheme(t){document.documentElement.classList.toggle('light',t==='light');localStorage.setItem(THEME_NAME,t);document.querySelectorAll('[data-theme]').forEach(b=>b.classList.toggle('active',b.dataset.theme===t))}
$('settingsDialog').addEventListener('click',e=>{if(e.target===$('settingsDialog'))$('settingsDialog').close()});if('serviceWorker'in navigator)window.addEventListener('load',()=>navigator.serviceWorker.register('/sw.js').catch(()=>{}));setTheme('dark');
localStorage.setItem(THREAD_NAME,thread);
setGreeting();
renderHistory();
render();
saveThread('New chat');
setStatus('Public access',true);
