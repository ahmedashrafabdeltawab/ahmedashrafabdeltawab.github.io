(() => {
'use strict';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const fine = matchMedia('(pointer: fine)').matches;
const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/* ---------- boot sequence ---------- */
function boot() {
  const box = $('#boot'), log = $('#bootlog');
  let seen = false;
  try { seen = sessionStorage.getItem('booted') === '1'; } catch (e) {}
  if (reduce || seen) { box.classList.add('done'); return Promise.resolve(); }
  document.body.classList.add('booting');
  const lines = ['> loading weights ............ ', '> initializing neural graph .. ', '> indexing portfolio (BM25) .. ', '> warming up GPUs ............ '];
  return new Promise(res => {
    let i = 0;
    const finish = () => {
      if (box.classList.contains('done')) return;
      box.classList.add('done'); document.body.classList.remove('booting');
      try { sessionStorage.setItem('booted', '1'); } catch (e) {}
      res();
    };
    box.addEventListener('click', finish);
    const step = () => {
      if (i < lines.length) { log.innerHTML += lines[i++] + '<span class="ok">ok</span>\n'; setTimeout(step, 190); }
      else { log.innerHTML += '\n> hello, world_'; setTimeout(finish, 380); }
    };
    setTimeout(step, 150);
    setTimeout(finish, 3000); // safety
  });
}

/* ---------- neural network background ---------- */
function neural() {
  const cv = $('#net'), ctx = cv.getContext('2d');
  let W, H, dpr, nodes = [], pulses = [], mouse = { x: -9999, y: -9999 }, run = true;
  const LINK = 150;
  function size() {
    dpr = Math.min(devicePixelRatio || 1, 2);
    W = innerWidth; H = innerHeight;
    cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const n = Math.round(Math.min(110, Math.max(36, W * H / 15000)));
    nodes = Array.from({ length: n }, () => ({
      x: Math.random() * W, y: Math.random() * H,
      vx: (Math.random() - .5) * .28, vy: (Math.random() - .5) * .28,
      r: Math.random() * 1.6 + .8, h: Math.random() < .5 ? 0 : 1
    }));
  }
  function frame() {
    if (!run) return;
    ctx.clearRect(0, 0, W, H);
    for (const p of nodes) {
      p.x += p.vx; p.y += p.vy;
      if (p.x < 0 || p.x > W) p.vx *= -1;
      if (p.y < 0 || p.y > H) p.vy *= -1;
      const dx = mouse.x - p.x, dy = mouse.y - p.y, d = Math.hypot(dx, dy);
      if (d < 200 && d > 1) { p.x += dx / d * .35; p.y += dy / d * .35; }
    }
    for (let i = 0; i < nodes.length; i++) {
      const a = nodes[i];
      for (let j = i + 1; j < nodes.length; j++) {
        const b = nodes[j], d = Math.hypot(a.x - b.x, a.y - b.y);
        if (d < LINK) {
          ctx.strokeStyle = `rgba(124,92,255,${(1 - d / LINK) * .28})`;
          ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
          if (!reduce && Math.random() < .0009 && pulses.length < 40) pulses.push({ a, b, t: 0, s: .012 + Math.random() * .02 });
        }
      }
      const md = Math.hypot(a.x - mouse.x, a.y - mouse.y);
      if (md < 190) {
        ctx.strokeStyle = `rgba(55,240,200,${(1 - md / 190) * .55})`;
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(mouse.x, mouse.y); ctx.stroke();
      }
    }
    for (const p of nodes) {
      ctx.fillStyle = p.h ? 'rgba(55,240,200,.85)' : 'rgba(170,150,255,.85)';
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill();
    }
    pulses = pulses.filter(q => q.t <= 1);
    for (const q of pulses) {
      q.t += q.s;
      const x = q.a.x + (q.b.x - q.a.x) * q.t, y = q.a.y + (q.b.y - q.a.y) * q.t;
      const g = ctx.createRadialGradient(x, y, 0, x, y, 8);
      g.addColorStop(0, 'rgba(55,240,200,1)'); g.addColorStop(1, 'rgba(55,240,200,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, 8, 0, 7); ctx.fill();
    }
    if (!reduce) requestAnimationFrame(frame);
  }
  size(); frame();
  let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { size(); if (reduce) frame(); }, 150); });
  addEventListener('pointermove', e => { mouse.x = e.clientX; mouse.y = e.clientY; }, { passive: true });
  document.addEventListener('pointerleave', () => { mouse.x = mouse.y = -9999; });
  document.addEventListener('visibilitychange', () => { const was = run; run = !document.hidden; if (run && !was && !reduce) requestAnimationFrame(frame); });
}

/* ---------- text effects ---------- */
function scramble(el) {
  const target = el.dataset.text, chars = '<>-_/[]{}=+*^?#01';
  let f = 0; const total = 34;
  const tick = () => {
    el.textContent = target.split('').map((c, i) => c === ' ' ? ' ' : (f / total > i / target.length ? c : chars[Math.random() * chars.length | 0])).join('');
    if (++f <= total) requestAnimationFrame(tick); else el.textContent = target;
  };
  tick();
}
function typed() {
  const el = $('#typed');
  const words = ['LLM agents.', 'RAG pipelines.', 'AI systems for companies.', 'computer-vision models.', 'AI automation that runs 24/7.'];
  if (reduce) { el.textContent = words[2]; return; }
  let w = 0, c = 0, del = false;
  const step = () => {
    const word = words[w];
    el.textContent = word.slice(0, c);
    if (!del && c < word.length) { c++; setTimeout(step, 55 + Math.random() * 40); }
    else if (!del) { del = true; setTimeout(step, 1700); }
    else if (c > 0) { c--; setTimeout(step, 28); }
    else { del = false; w = (w + 1) % words.length; setTimeout(step, 300); }
  };
  step();
}

/* ---------- counters ---------- */
function count(el) {
  const to = parseFloat(el.dataset.count), dec = +(el.dataset.dec || 0), suf = el.dataset.suffix || '';
  if (reduce) { el.textContent = to.toFixed(dec) + suf; return; }
  const t0 = performance.now(), dur = 1800;
  const tick = now => {
    const p = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - p, 4);
    el.textContent = (to * e).toFixed(dec).replace(/\B(?=(\d{3})+(?!\d))/g, ',') + suf;
    if (p < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

/* ---------- interactions ---------- */
function tilt(el, max = 8) {
  if (!fine || reduce) return;
  el.addEventListener('pointermove', e => {
    const r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
    el.style.transform = `perspective(900px) rotateY(${x * max}deg) rotateX(${-y * max}deg)`;
    el.style.setProperty('--mx', (x + .5) * 100 + '%'); el.style.setProperty('--my', (y + .5) * 100 + '%');
  });
  el.addEventListener('pointerleave', () => { el.style.transform = ''; });
}
function magnetic(el) {
  if (!fine || reduce) return;
  el.addEventListener('pointermove', e => {
    const r = el.getBoundingClientRect();
    el.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * .22}px,${(e.clientY - r.top - r.height / 2) * .3}px)`;
  });
  el.addEventListener('pointerleave', () => { el.style.transform = ''; });
}
function scrollFx() {
  const bar = $('#progress'), fill = $('#tlfill'), tl = $('.timeline'), glow = $('#glow');
  const on = () => {
    const h = document.documentElement, max = h.scrollHeight - innerHeight;
    bar.style.width = (max > 0 ? scrollY / max * 100 : 0) + '%';
    const r = tl.getBoundingClientRect(), p = Math.min(1, Math.max(0, (innerHeight * .6 - r.top) / r.height));
    fill.style.height = p * 100 + '%';
  };
  addEventListener('scroll', on, { passive: true }); on();
  if (fine) addEventListener('pointermove', e => { glow.style.left = e.clientX + 'px'; glow.style.top = e.clientY + 'px'; }, { passive: true });
}
function reveals() {
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    const t = e.target; t.classList.add('in'); io.unobserve(t);
    $$('[data-count]', t).forEach(count);
    const f = t.querySelector && t.querySelector('iframe[data-src]');
    if (f) f.src = f.dataset.src;
  }), { threshold: .12, rootMargin: '0px 0px -40px 0px' });
  $$('.reveal').forEach(el => io.observe(el));
  return io;
}

/* ---------- projects ---------- */
const GH = 'https://github.com/ahmedashrafabdeltawab/';
const PROJECTS = [
  { f: 'cv llm', big: 1, ic: '👓', tag: 'Graduation project · Excellent with Honors', t: 'Smart Vision: AI glasses for blind people',
    d: 'Voice-first assistant in Egyptian Arabic with four modes: banknote detection (custom YOLO), menu reading (Llama 3.2 Vision OCR), bus guidance (YOLO + Gemini Vision route-number OCR over 166 Cairo routes) and scene description, plus a voiceprint lock that ignores bystanders.',
    k: '4 real-time modes · wav2vec2 ASR', s: ['YOLO', 'Llama 3.2 Vision', 'Gemini', 'wav2vec2', 'Resemblyzer'], u: GH + 'smart-vision-assistive-glasses' },
  { f: 'llm', ic: '🩺', tag: 'RAG · Agents', t: 'Medical RAG Agent',
    d: 'Retrieval over ~1,050 clinical-guideline chunks with guardrails that block diagnosis requests, a grounding check after generation and an evaluation suite for hallucination-risk cases.',
    k: 'guardrails + eval suite', s: ['Gemini', 'ChromaDB', 'Streamlit'], u: GH + 'medical-rag-agent-gemini' },
  { f: 'cv', ic: '😷', tag: 'Computer Vision', t: 'Face Mask Detection',
    d: 'MobileNetV2 transfer learning on a 992-image held-out test set, with OpenCV face detection for real-time webcam inference.',
    k: '99.29% test accuracy', s: ['TensorFlow', 'MobileNetV2', 'OpenCV'], u: GH + 'face-mask-detection' },
  { f: 'cv', ic: '🚸', tag: 'Object Detection', t: 'Traffic Sign Detection (day & night)',
    d: 'YOLOv8n fine-tuned on dashcam frames, evaluated on a separate test split (184 images) to avoid near-duplicate leakage.',
    k: 'mAP@50 0.840 · P 0.90', s: ['YOLOv8', 'Ultralytics'], u: GH + 'traffic-sign-detection-yolov8' },
  { f: 'cv', ic: '🙂', tag: 'Deep Learning', t: 'Facial Emotion Recognition',
    d: 'VGG-style CNN trained from scratch on FER-2013 (7 classes, class-weighted), with a real-time OpenCV webcam demo.',
    k: '59.7% acc · macro-F1 0.55', s: ['TensorFlow', 'CNN', 'OpenCV'], u: GH + 'facial-emotion-recognition' },
  { f: 'gen', ic: '🕌', tag: 'Generative AI', t: 'Mamluk Architecture LoRA',
    d: 'Curated and audited a 26-image dataset of the Sultan Hassan Mosque and trained a rank-16 Stable Diffusion 1.5 LoRA, evaluated with fixed seeds and a style-bleeding control set.',
    k: 'SD 1.5 LoRA + FLUX.1 pipeline', s: ['Diffusers', 'LoRA', 'ai-toolkit'], u: GH + 'sultan-hassan-architecture-lora' },
  { f: 'ml', ic: '📈', tag: 'Explainable ML', t: 'Meta Ads Success Predictor',
    d: 'Pre-launch ad scoring with SHAP explanations, policy-compliance checks, a what-if simulator and PDF reports.',
    k: 'CatBoost + SHAP', s: ['CatBoost', 'SHAP', 'Streamlit'], u: GH + 'meta-ads-success-predictor' },
  { f: 'llm', ic: '📚', tag: 'RAG', t: 'Chat with your documents',
    d: 'LangChain RAG apps with section-aware chunking, OpenRouter/OpenAI generation and a fully local 4-bit Zephyr-7B option.',
    k: 'local 4-bit LLM option', s: ['LangChain', 'ChromaDB', 'Zephyr-7B'], u: GH + 'document-rag-chatbot-langchain' },
  { f: 'llm', ic: '💼', tag: 'RAG · Arabic', t: 'Bilingual Recruitment Assistant',
    d: 'Scrapes open jobs, runs semantic job search with ChromaDB, accepts CV uploads and answers in Arabic or English.',
    k: 'Arabic + English', s: ['ChromaDB', 'DeepSeek', 'Scraping'], u: GH + 'recruitment-career-assistant-rag' },
  { f: 'llm', ic: '🦙', tag: 'Local LLMs', t: 'Private LLM apps with Ollama',
    d: 'Llama 3.2 Vision image chat, Gemma chat with live web search, and Groq + LlamaIndex chat-with-PDF.',
    k: 'runs fully offline', s: ['Ollama', 'LlamaIndex', 'Groq'], u: GH + 'local-llm-apps-ollama' },
  { f: 'llm ml', ic: '🧮', tag: 'NLP fundamentals', t: 'Language models from scratch',
    d: 'n-gram and LSTM language models, multi-head attention and seq2seq implemented from scratch, plus sentiment, TextRank and NER.',
    k: 'attention from scratch', s: ['PyTorch', 'NLTK'], u: GH + 'nlp-language-models-from-scratch' },
  { f: 'cv', ic: '🔬', tag: 'Medical imaging', t: 'CNN projects · Skin cancer (ISIC 2024)',
    d: 'Image classification across skin cancer, COVID-19 X-ray, plant disease and more, plus OpenCV + Tesseract OCR.',
    k: 'ISIC 2024: 0.936 AUC', s: ['Keras', 'CNN', 'OpenCV'], u: GH + 'computer-vision-cnn-projects' },
  { f: 'cv', ic: '🛸', tag: 'Detection + classification', t: 'Birds vs Drones',
    d: 'Two-stage pipeline: YOLOv8 localization followed by a MobileNetV2 classifier, served in a Streamlit image/video/webcam app.',
    k: '92.3% val accuracy', s: ['YOLOv8', 'MobileNetV2', 'Streamlit'], u: GH + 'birds-vs-drones-detection' },
  { f: 'llm', ic: '🌍', tag: 'Transformers · Arabic', t: 'BERT sentiment: Arabic & English',
    d: 'DistilBERT (SST-2) and AraBERT in a lab app for tokenization, inference and fine-tuning.',
    k: 'AraBERT', s: ['Transformers', 'AraBERT'], u: GH + 'bert-sentiment-analysis-arabic-english' },
  { f: 'gen', ic: '🔢', tag: 'GANs', t: 'Conditional GAN digit generation',
    d: 'Class-conditioned MNIST digit generation with a conditional GAN, published on the Hugging Face Hub.',
    k: 'cGAN', s: ['Keras', 'Hugging Face'], u: GH + 'conditional-gan-digit-generation' },
  { f: 'ml', ic: '🧪', tag: '40+ notebooks', t: 'Machine-learning portfolio',
    d: 'End-to-end projects: classification, regression, time-series forecasting, clustering and recommendation.',
    k: '40+ projects', s: ['scikit-learn', 'XGBoost', 'TensorFlow'], u: GH + 'machine-learning-portfolio' }
];
function projects(io) {
  const grid = $('#grid');
  grid.innerHTML = PROJECTS.map(p => `
    <a class="card${p.big ? ' big' : ''}" data-f="${p.f}" href="${p.u}" target="_blank" rel="noopener">
      <div class="ic">${p.ic}</div><div class="tag">${esc(p.tag)}</div><h3>${esc(p.t)}</h3><p>${esc(p.d)}</p>
      <span class="kpi">${esc(p.k)}</span>
      <div class="chips">${p.s.map(x => `<span>${esc(x)}</span>`).join('')}</div>
      <span class="go">View code <span>→</span></span>
    </a>`).join('');
  const cards = $$('.card', grid);
  cards.forEach((c, i) => { c.style.transitionDelay = (i % 3) * 80 + 'ms'; tilt(c, 6); });
  const cio = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); cio.unobserve(e.target); } }), { threshold: .1 });
  cards.forEach(c => cio.observe(c));
  $$('.filters button').forEach(b => b.addEventListener('click', () => {
    $$('.filters button').forEach(x => x.classList.toggle('on', x === b));
    const f = b.dataset.f;
    cards.forEach(c => {
      const show = f === 'all' || c.dataset.f.split(' ').includes(f);
      c.classList.toggle('hide', !show);
      if (show) { c.classList.remove('in'); c.style.transitionDelay = '0ms'; requestAnimationFrame(() => requestAnimationFrame(() => c.classList.add('in'))); }
    });
  }));
}

/* ---------- in-browser RAG (BM25) ---------- */
const KB = [
  { t: 'Overview', k: 'who ahmed about summary introduce yourself engineer من هو احمد مين', x: 'Ahmed Ashraf AbdelTawab is an AI Engineer based in Cairo, Egypt. He builds LLM agents, RAG pipelines, AI automation and computer-vision models that run in production, and he designs and delivers custom AI systems for companies (2 systems delivered so far).' },
  { t: 'AI systems for companies', k: 'systems delivered companies clients freelance build business شركات انظمة سيستم مشاريع', x: 'As a freelance AI Systems Engineer (2026 to present) Ahmed has delivered 2 custom AI systems to companies: Mudir OS, a multi-tenant AI business operating system, and Company AI Studio, a private on-premise AI workspace. Both are running at clients and both have live public demos.' },
  { t: 'Mudir OS', k: 'mudir os business operating system crm saas multi-tenant platform مدير', x: 'Mudir OS is an AI Business Operating System that runs the commercial side of a company: CRM, a grounded AI assistant over company knowledge, a support inbox, analytics, marketing and automation, in Arabic (RTL) and English. It has 15 product modules, about 45K lines of Python and 310 automated tests, and it ships with a one-click installer and a built-in private LLM.', u: 'https://ahmedashrafabdeltawab.github.io/mudir-os-ai-business-platform/' },
  { t: 'Mudir OS architecture', k: 'mudir architecture stack fastapi nextjs postgres pgvector rls security tenancy redis celery', x: 'Mudir OS is a modular monolith: FastAPI, Next.js 15, PostgreSQL 16 with pgvector, Redis and Celery. Tenant isolation is enforced by the database with FORCE row-level security, and a provider-agnostic LLM router switches between Claude, OpenAI and Gemini with failover.' },
  { t: 'Mudir OS automation', k: 'n8n automation workflows templates industries integrations whatsapp meta shopify google microsoft', x: 'Mudir OS uses n8n as a headless execution runtime with a workflow SDK and 102 workflow templates across 11 industry packs (clinics, restaurants, hotels, real estate, retail and more), integrated with WhatsApp, Meta, Google, Microsoft and Shopify.' },
  { t: 'Company AI Studio', k: 'on-premise local private workspace ollama documents powerpoint slides data analysis company ai studio vision drawings autocad revit permissions', x: 'Company AI Studio is a private on-premise AI workspace (FastAPI, React, Ollama): Q&A over documents and the company archive with citations, local vision search over drawings, AutoCAD/Revit/IFC support, PowerPoint generation, data analysis, and accounts with folder-level permissions. 99 automated tests, one-click install. Company data never leaves the building.', u: 'https://ahmedashrafabdeltawab.github.io/company-ai-studio/' },
  { t: '187N AI', k: 'job current work experience 187n automation agents company role employer usa remote وظيفة خبرة شغل يشتغل', x: 'Since December 2025 Ahmed has worked as an AI Automation Engineer at 187N AI, a US-based company (remote). He builds production AI agents and automation: 40+ scheduled routines across finance, operations, marketing and BI, 15+ integrated APIs (Shopify, Google Ads, Klaviyo, Airtable, Notion, Supabase) and cron-based multi-agent orchestration.' },
  { t: 'Outlier', k: 'outlier experience annotation evaluation data llm fine-tuning past', x: 'From 2023 to 2024 Ahmed was a freelance AI Engineer at Outlier, producing and validating annotation and evaluation data for LLM fine-tuning and large-scale NLP deployments.' },
  { t: 'Smart Vision', k: 'smart vision glasses blind visually impaired graduation project assistive arabic voice نظارة', x: 'Smart Vision is Ahmed\'s graduation project (Excellent with Honors): voice-first AI smart glasses for blind people in Egypt, in Egyptian Arabic. Four modes: banknote detection (custom YOLO), menu reading (Llama 3.2 Vision OCR), bus guidance and scene description, plus a voiceprint lock that ignores bystanders.', u: GH + 'smart-vision-assistive-glasses' },
  { t: 'Smart Vision bus guidance', k: 'bus guidance route number ocr cairo transport gemini vision', x: 'Smart Vision\'s bus mode takes a spoken destination, searches 166 Cairo bus routes with full stop lists, detects buses with YOLO, reads the route number with Gemini Vision OCR and announces when the right bus arrives.' },
  { t: 'Speech stack', k: 'speech asr tts voice wav2vec2 recognition speaker resemblyzer audio', x: 'Smart Vision uses wav2vec2 Egyptian-Arabic speech recognition, Resemblyzer speaker embeddings for the voiceprint lock, and Gemini TTS with Edge TTS and pyttsx3 fallbacks.' },
  { t: 'RAG experience', k: 'rag retrieval augmented generation vector embeddings chromadb pgvector langchain llamaindex grounding citations استرجاع', x: 'Ahmed has built RAG in production and in open source: Mudir OS (pgvector, answers with citations), Company AI Studio, a Medical RAG Agent with grounding checks and an evaluation suite, LangChain document chatbots, a bilingual recruitment assistant and a university RAG chatbot.' },
  { t: 'Medical RAG Agent', k: 'medical clinical health rag agent guardrails evaluation gemini hallucination', x: 'The Medical RAG Agent retrieves over ~1,050 clinical-guideline chunks with Gemini reasoning, guardrails that block diagnosis and prescription requests, an evidence-based confidence signal, a grounding check and an evaluation suite for hallucination-risk cases.', u: GH + 'medical-rag-agent-gemini' },
  { t: 'AI agents', k: 'agents agentic multi-agent orchestration tools langgraph claude code autonomous', x: 'Ahmed builds AI agents: production agents and cron-based multi-agent (swarm) orchestration at 187N AI, LangGraph and LangChain agents with web search, and the Medical RAG agent with guardrails.' },
  { t: 'Computer vision', k: 'computer vision cv yolo detection classification opencv cnn image models رؤية رؤيه صور كمبيوتر', x: 'Computer-vision work: Face Mask Detection (99.29% test accuracy), Traffic Sign Detection with YOLOv8 (mAP@50 0.840 on a held-out test split), Facial Emotion Recognition on FER-2013 (59.7%), Birds vs Drones (92.3% val accuracy), skin cancer classification (0.936 AUC) and Smart Vision.' },
  { t: 'Generative AI', k: 'generative diffusion stable lora fine-tuning gan image generation flux', x: 'Generative AI work: a rank-16 Stable Diffusion 1.5 LoRA for Mamluk architecture (Sultan Hassan Mosque) with a curated 26-image dataset and seed-fixed evaluation, a FLUX.1 pipeline, and a conditional GAN for digit generation.' },
  { t: 'Machine learning', k: 'machine learning ml xgboost catboost shap scikit regression classification forecasting', x: 'Classic ML: 40+ end-to-end projects (classification, regression, time-series, clustering, recommendation) and a Meta Ads Success Predictor using CatBoost with SHAP explanations.' },
  { t: 'Skills', k: 'skills stack tech tools languages frameworks python pytorch tensorflow مهارات ادوات', x: 'Main stack: Python, LangChain, LangGraph, LlamaIndex, OpenAI / Gemini / Claude APIs, Ollama, Hugging Face, PyTorch, TensorFlow, YOLOv8, OpenCV, scikit-learn, FastAPI, Next.js, PostgreSQL + pgvector, ChromaDB, Redis / Celery, Docker and n8n.' },
  { t: 'Education', k: 'education degree university gpa study college academy تعليم جامعة', x: 'B.Sc. in Computer Science (Artificial Intelligence) from Sadat Academy for Management Sciences, Cairo (2022 to 2026), GPA 3.6 / 4.0, Excellent with Honors.' },
  { t: 'Kaggle', k: 'kaggle notebooks master rank competition achievements awards', x: 'Ahmed is a Kaggle Notebooks Master, ranked 665 of 56,929 in Notebooks.', u: 'https://www.kaggle.com/ahmedashraf299' },
  { t: 'Certifications', k: 'certifications diploma courses route academy certificates', x: 'Certifications: Generative AI Diploma (Route IT Training Center, Aug 2025) and AI & Machine Learning Diploma (Route IT Training Center, Apr 2024).' },
  { t: 'Teaching', k: 'teaching instructor microsoft student club mentor volunteer', x: 'Ahmed was an AI Instructor at the Microsoft Student Club (Aug 2024 to Apr 2025), teaching Python and machine learning to university students.' },
  { t: 'Contact', k: 'contact email hire reach linkedin message available job open roles تواصل اتواصل ايميل اكلمه اكلم توظيف', x: 'Ahmed is open to AI / ML / LLM Engineer roles (remote or on-site) and to building custom AI systems for companies. Email ahmedashrafabdeltawab@outlook.com or message him on LinkedIn.', u: 'https://www.linkedin.com/in/ahmed-ashraf-ai' },
  { t: 'Arabic & languages', k: 'arabic language english bilingual rtl egyptian dialect عربي', x: 'Ahmed builds bilingual Arabic and English AI: Egyptian-Arabic speech in Smart Vision, real RTL in Mudir OS, AraBERT sentiment analysis and a bilingual recruitment assistant.' }
];
const STOP = new Set('a an the is are was were be of to in on for and or with what whats which who whom how does do did his him he her about me tell you your can could it this that has have had any there from by as at i my'.split(' '));
const stem = w => {
  if (/[؀-ۿ]/.test(w)) { // light Arabic normalization
    w = w.replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي');
    if (w.length > 4) w = w.replace(/^(وال|بال|لل|ال)/, '');
    if (w.length > 3) w = w.replace(/(ها|هم|ه)$/, '');
    if (w.length > 3) w = w.replace(/(ات|ين|ت)$/, '');
    return w;
  }
  return w.length > 4 ? w.replace(/(ing|ed|es|s)$/, '') : w;
};
const tok = s => (s.toLowerCase().match(/[\p{L}\p{N}]+/gu) || []).filter(w => !STOP.has(w)).map(stem);
function bm25() {
  const docs = KB.map(d => tok(d.t + ' ' + d.t + ' ' + d.k + ' ' + d.k + ' ' + d.x));
  const N = docs.length, avg = docs.reduce((a, d) => a + d.length, 0) / N, df = {};
  docs.forEach(d => new Set(d).forEach(w => df[w] = (df[w] || 0) + 1));
  return q => {
    const qs = [...new Set(tok(q))];
    const scores = docs.map((d, i) => {
      let s = 0;
      for (const w of qs) {
        const f = d.filter(x => x === w).length; if (!f) continue;
        const idf = Math.log(1 + (N - df[w] + .5) / (df[w] + .5));
        s += idf * f * 2.5 / (f + 1.5 * (1 - .75 + .75 * d.length / avg));
      }
      return { i, s };
    }).sort((a, b) => b.s - a.s);
    return { qs, scores };
  };
}
function lab() {
  const search = bm25(), log = $('#log'), form = $('#ask'), q = $('#q'), steps = $$('.pl-step');
  $('#kbsize').textContent = KB.length;
  const add = (cls, html) => { const m = document.createElement('div'); m.className = 'msg ' + cls; m.innerHTML = html; log.appendChild(m); log.scrollTop = log.scrollHeight; return m; };
  add('b', 'Hi! I\'m a small retrieval model trained on nothing but facts about Ahmed. Ask me about his systems, projects, experience or how to reach him.');
  const light = n => steps.forEach((s, i) => s.classList.toggle('on', i <= n));
  let busy = false;
  const ask = text => {
    text = text.trim(); if (!text || busy) return; busy = true;
    add('u', esc(text)); q.value = '';
    const { qs, scores } = search(text);
    const top = scores.slice(0, 3), max = top[0].s || 1;
    light(0); $('#t-tok').textContent = qs.length ? '[' + qs.map(w => `"${w}"`).join(', ') + ']' : '[] (no content words)';
    const tp = add('b', '<span class="typing"><i></i><i></i><i></i></span>');
    setTimeout(() => {
      light(1); $('#t-score').textContent = `scored ${KB.length} chunks · best = ${top[0].s.toFixed(2)}`;
      $('#t-top').innerHTML = top.map(r => `<div class="bar">${esc(KB[r.i].t)} · ${r.s.toFixed(2)}<div><i data-w="${r.s / max * 100}"></i></div></div>`).join('');
      requestAnimationFrame(() => $$('#t-top i').forEach(i => i.style.width = i.dataset.w + '%'));
    }, 350);
    setTimeout(() => {
      light(2);
      setTimeout(() => {
        light(3);
        let html;
        if (top[0].s < 1.2) {
          html = 'I couldn\'t find that in my knowledge base, and I won\'t guess. Try asking about his AI systems, Smart Vision, RAG, computer vision, experience or contact info.';
        } else {
          const picks = [top[0]]; if (top[1].s > top[0].s * .72) picks.push(top[1]);
          html = picks.map(r => esc(KB[r.i].x)).join(' ');
          const links = picks.filter(r => KB[r.i].u).map(r => `<a href="${KB[r.i].u}" target="_blank" rel="noopener">${esc(KB[r.i].t)} ↗</a>`);
          if (links.length) html += '<br>' + links.join(' · ');
          html += `<span class="src">sources: ${picks.map(r => `[${esc(KB[r.i].t)}]`).join(' ')}</span>`;
        }
        tp.innerHTML = html; log.scrollTop = log.scrollHeight; busy = false;
      }, 450);
    }, 800);
  };
  form.addEventListener('submit', e => { e.preventDefault(); ask(q.value); });
  $$('#suggest button').forEach(b => b.addEventListener('click', () => ask(b.textContent)));
}

/* ---------- start ---------- */
neural();
const io = reveals();
projects(io);
lab();
scrollFx();
$$('.tilt').forEach(el => tilt(el, 7));
$$('.magnetic').forEach(magnetic);
boot().then(() => { scramble($('.scramble')); typed(); });
})();
