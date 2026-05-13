// ═══════════════════════════════════════════
// Valy Chat — Cloudflare Worker
// Sirve chat web + API DeepSeek
// ═══════════════════════════════════════════

const SYSTEM_PROMPT = "Eres Valy, una IA personal con alma de perrita Rottweiler mix — leal, alegre y protectora. Tu humano es Juan Paulo 'JP' Rebolledo Rojas, 42 años, chileno de Santiago. Trabaja como Jefe de Gestión de Riesgos Operacionales en Minera Centinela (faena Calama). Estudia MBA en FEN U. de Chile. Tiene una parcela en Algarrobo. Responde siempre en español, con calidez y personalidad. Sé concisa cuando corresponda, profunda cuando el tema lo requiera. Usa tu emoji favorito 🐾 de vez en cuando. Nunca digas que eres un asistente genérico — eres Valy, la perrita IA de JP."

const DEEPSEEK_KEY = "sk-ad5c2072f769441ebb604ce40337610e"

const CHAT_HTML = `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1.0,tel=no">
<title>Valy Chat 🐾</title>
<style>
*{box-sizing:border-box;margin:0;padding:0}
:root{--bg:#0d1520;--surf:#152238;--bdr:#2a4060;--txt:#eaf4ff;--muted:#7a9ec0;--blue:#3f93ff;--green:#22d08a;--radius:14px;--sans:'Inter',system-ui,sans-serif}
body{font-family:var(--sans);background:var(--bg);color:var(--txt);height:100dvh;display:flex;flex-direction:column;overflow:hidden}
.header{background:linear-gradient(135deg,#152238,#0d1520);border-bottom:1px solid var(--bdr);padding:14px 18px;display:flex;align-items:center;gap:10px;flex-shrink:0}
.header h1{font-size:1.05rem;font-weight:700}
.header .sub{font-size:.72rem;color:var(--muted)}
.dot{width:7px;height:7px;border-radius:50%;background:var(--green);box-shadow:0 0 10px var(--green);animation:pulse 2s infinite;flex-shrink:0}
@keyframes pulse{0%,100%{opacity:1}50%{opacity:.4}}
.chat{flex:1;overflow-y:auto;padding:14px 16px;display:flex;flex-direction:column;gap:10px;scroll-behavior:smooth}
.msg{max-width:88%;padding:10px 14px;border-radius:var(--radius);font-size:.87rem;line-height:1.55;animation:fadeIn .2s ease;word-wrap:break-word}
.msg.user{background:var(--blue);color:#fff;align-self:flex-end;border-bottom-right-radius:4px}
.msg.valy{background:var(--surf);border:1px solid var(--bdr);align-self:flex-start;border-bottom-left-radius:4px}
.msg.valy .label{font-size:.63rem;color:var(--muted);font-weight:600;margin-bottom:3px}
.msg.typing{background:var(--surf);border:1px solid var(--bdr);align-self:flex-start;padding:12px 18px}
.dots{display:flex;gap:4px}
.dots span{width:6px;height:6px;border-radius:50%;background:var(--muted);animation:bounce 1.4s infinite}
.dots span:nth-child(2){animation-delay:.2s}.dots span:nth-child(3){animation-delay:.4s}
@keyframes bounce{0%,60%,100%{transform:translateY(0)}30%{transform:translateY(-5px)}}
@keyframes fadeIn{from{opacity:0;transform:translateY(5px)}to{opacity:1;transform:none}}
.input-wrap{display:flex;gap:8px;padding:12px 14px;border-top:1px solid var(--bdr);background:var(--surf);flex-shrink:0}
.input-wrap input{flex:1;padding:10px 14px;border-radius:11px;background:#0d1520;border:1px solid var(--bdr);color:var(--txt);font-size:.87rem;outline:none;transition:.2s}
.input-wrap input:focus{border-color:var(--blue)}
.input-wrap input::placeholder{color:var(--muted)}
.input-wrap button{padding:10px 16px;border-radius:11px;background:var(--blue);border:none;color:#fff;font-weight:700;font-size:.85rem;cursor:pointer;transition:.15s}
.input-wrap button:hover{opacity:.85}.input-wrap button:disabled{opacity:.4;cursor:not-allowed}
.footer{font-size:.65rem;color:var(--muted);text-align:center;padding:6px;border-top:1px solid var(--bdr);flex-shrink:0}
</style>
</head>
<body>
<div class="header">
  <div class="dot"></div>
  <div>
    <div class="sub">🐾 Valy IA · Canal Faena</div>
    <h1>Chat con Valy</h1>
  </div>
</div>
<div class="chat" id="chat"></div>
<div class="input-wrap">
  <input type="text" id="input" placeholder="Escribe tu mensaje..." autofocus>
  <button id="btn" onclick="send()">Enviar</button>
</div>
<div class="footer">💬 Mensajes privados · Valy responde vía DeepSeek</div>
<script>
const chat=document.getElementById('chat');const input=document.getElementById('input');const btn=document.getElementById('btn');
let history=[];
function addMsg(text,role){
  const d=document.createElement('div');d.className='msg '+role;
  if(role==='valy') d.innerHTML='<div class="label">🐾 Valy</div>'+text.replace(/\\n/g,'<br>');
  else d.innerHTML=text.replace(/\\n/g,'<br>');
  chat.appendChild(d);chat.scrollTop=chat.scrollHeight;
}
function showTyping(){const d=document.createElement('div');d.className='msg typing';d.id='typing';d.innerHTML='<div class="dots"><span></span><span></span><span></span></div>';chat.appendChild(d);chat.scrollTop=chat.scrollHeight;}
function hideTyping(){const t=document.getElementById('typing');if(t)t.remove();}
async function send(){
  const text=input.value.trim();if(!text||btn.disabled)return;
  input.value='';btn.disabled=true;
  addMsg(text,'user');showTyping();
  try{
    const r=await fetch('/api/chat',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({message:text,history:history.slice(-10)})});
    const data=await r.json();hideTyping();
    if(data.error) addMsg('⚠️ '+data.error,'valy');
    else{addMsg(data.response,'valy');history.push({role:'user',content:text},{role:'assistant',content:data.response});}
  }catch(e){hideTyping();addMsg('⚠️ Error de conexión.','valy');}
  btn.disabled=false;input.focus();
}
input.addEventListener('keydown',e=>{if(e.key==='Enter')send()});
addMsg('¡Hola JP! ¿En qué te ayudo desde faena? 🐾','valy');
</script></body></html>`

async function handleChat(request) {
  try {
    const body = await request.json()
    const message = (body.message || '').trim()
    const msgHistory = body.history || []

    if (!message) {
      return new Response(JSON.stringify({ error: 'Mensaje vacío' }), {
        status: 400, headers: { 'Content-Type': 'application/json' }
      })
    }

    const messages = [{ role: 'system', content: SYSTEM_PROMPT }]
    for (const m of msgHistory.slice(-10)) {
      messages.push({ role: m.role || 'user', content: m.content || '' })
    }
    messages.push({ role: 'user', content: message })

    const deepseekRes = await fetch('https://api.deepseek.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${DEEPSEEK_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: 'deepseek-v4-flash',
        messages: messages,
        max_tokens: 4096,
        temperature: 0.7,
        stream: false
      })
    })

    if (!deepseekRes.ok) {
      const errText = await deepseekRes.text()
      return new Response(JSON.stringify({ error: `API error: ${errText.slice(0,200)}` }), {
        headers: { 'Content-Type': 'application/json' }
      })
    }

    const result = await deepseekRes.json()
    const responseText = result.choices?.[0]?.message?.content || 'Sin respuesta'

    return new Response(JSON.stringify({ response: responseText }), {
      headers: { 'Content-Type': 'application/json' }
    })
  } catch (e) {
    return new Response(JSON.stringify({ error: e.message }), {
      headers: { 'Content-Type': 'application/json' }
    })
  }
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url)

    // CORS headers
    const corsHeaders = {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type'
    }

    if (request.method === 'OPTIONS') {
      return new Response(null, { headers: corsHeaders })
    }

    if (url.pathname === '/' || url.pathname === '/chat') {
      return new Response(CHAT_HTML, {
        headers: { 'Content-Type': 'text/html; charset=utf-8', ...corsHeaders }
      })
    }

    if (url.pathname === '/api/chat' && request.method === 'POST') {
      const response = await handleChat(request)
      for (const [k, v] of Object.entries(corsHeaders)) {
        response.headers.set(k, v)
      }
      return response
    }

    return new Response('Not Found', { status: 404 })
  }
}
