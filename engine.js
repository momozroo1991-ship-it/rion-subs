let B = "1", CB = "1", CUR = "", STF = "", pollTimer = null, CUR_MODE = "RUB", ADMIN_PASS = "", EDIT_MODE = false;
let CM = { "1": [], "2": [], "3": [], "4": [], "5": [] };
let CART = JSON.parse(localStorage.getItem("rion_cart") || "[]");
let CURRENT_LOGO = "";

function setBrandLogo(url) {
  if (!url) return;
  CURRENT_LOGO = url;
  document.querySelectorAll(".rion-logo-box").forEach(el => {
    el.innerHTML = `<img src="${url}" referrerpolicy="no-referrer">`;
  });
}

// محرك المجسم 3D المعدني الصلب + التلاشي إلى خيوط دقيقة (مثل Trivus تماماً)
const pCanvas = document.getElementById("particleCanvas");
const pCtx = pCanvas.getContext("2d");

function renderMetallic3DModel(type) {
  const off = document.createElement("canvas");
  off.width = 350; off.height = 350;
  const c = off.getContext("2d");

  // رسم ظل وبروز 3D متعدد الطبقات لإعطاء سماكة معدنية حقيقية
  for (let depth = 14; depth >= 0; depth--) {
    c.save();
    c.translate(depth * 0.7, depth * 0.5);
    const shade = depth === 0 ? "#e0f2fe" : `rgb(${25 + (14 - depth) * 9}, ${45 + (14 - depth) * 12}, ${75 + (14 - depth) * 13})`;
    c.fillStyle = shade;
    c.strokeStyle = depth === 0 ? "#38bdf8" : shade;
    c.lineWidth = depth === 0 ? 5 : 18;
    c.lineJoin = "round";
    c.lineCap = "round";

    if (type === 0) {
      // درع 3D معدني صلب مع علامة تعجب محفورة
      c.beginPath();
      c.moveTo(175, 42); c.lineTo(282, 85); c.lineTo(272, 195);
      c.quadraticCurveTo(255, 268, 175, 305);
      c.quadraticCurveTo(95, 268, 78, 195);
      c.lineTo(68, 85); c.closePath();
      c.fill(); c.stroke();
      if (depth === 0) {
        c.fillStyle = "#04060b";
        c.fillRect(166, 112, 18, 92);
        c.beginPath(); c.arc(175, 232, 11, 0, Math.PI * 2); c.fill();
      }
    } else if (type === 1) {
      // سجل 3D ملفوف
      c.beginPath(); c.roundRect(82, 48, 186, 254, 24); c.fill(); c.stroke();
      if (depth === 0) {
        c.fillStyle = "#04060b";
        c.fillRect(116, 102, 118, 14);
        c.fillRect(116, 145, 118, 14);
        c.fillRect(116, 188, 82, 14);
      }
    } else if (type === 2) {
      // مبنى 3D بأعمدة
      c.beginPath(); c.moveTo(175, 46); c.lineTo(295, 112); c.lineTo(55, 112); c.closePath(); c.fill(); c.stroke();
      c.fillRect(82, 124, 26, 125); c.fillRect(162, 124, 26, 125); c.fillRect(242, 124, 26, 125);
      c.fillRect(58, 258, 234, 24);
    } else if (type === 3) {
      // سماعة رأس 3D معدنية
      c.lineWidth = 24;
      c.beginPath(); c.arc(175, 180, 105, Math.PI, 0); c.stroke();
      c.beginPath(); c.roundRect(54, 175, 44, 96, 18); c.fill();
      c.beginPath(); c.roundRect(252, 175, 44, 96, 18); c.fill();
    } else if (type === 4) {
      // يد تحكم 3D
      c.beginPath(); c.roundRect(50, 110, 250, 130, 62); c.fill(); c.stroke();
      if (depth === 0) {
        c.fillStyle = "#04060b";
        c.fillRect(104, 152, 14, 46); c.fillRect(88, 168, 46, 14);
        c.beginPath(); c.arc(226, 160, 10, 0, 7); c.arc(248, 184, 10, 0, 7); c.fill();
      }
    } else {
      // تاج 3D ملكي
      c.beginPath();
      c.moveTo(58, 250); c.lineTo(58, 112); c.lineTo(118, 175); c.lineTo(175, 88);
      c.lineTo(232, 175); c.lineTo(292, 112); c.lineTo(292, 250); c.closePath();
      c.fill(); c.stroke();
    }
    c.restore();
  }
  return off;
}

const MODELS_3D = [0, 1, 2, 3, 4, 5].map(renderMetallic3DModel);
let shards = [];
let morphProgress = 1;
let activeModelIdx = 0;

function triggerShardMorph(nextIdx) {
  const prevCanvas = MODELS_3D[activeModelIdx];
  const nextCanvas = MODELS_3D[nextIdx];
  activeModelIdx = nextIdx;
  const pData = prevCanvas.getContext("2d").getImageData(0, 0, 350, 350).data;
  const nData = nextCanvas.getContext("2d").getImageData(0, 0, 350, 350).data;

  shards = [];
  for (let y = 0; y < 350; y += 4) {
    for (let x = 0; x < 350; x += 4) {
      const idx = (y * 350 + x) * 4;
      const hasPrev = pData[idx + 3] > 60;
      const hasNext = nData[idx + 3] > 60;
      if (hasPrev || hasNext) {
        shards.push({
          sx: x, sy: y,
          tx: hasNext ? x : x - 140 - Math.random() * 120,
          ty: hasNext ? y : y + (Math.random() - 0.5) * 90,
          col: hasNext ? `rgb(${nData[idx]},${nData[idx + 1]},${nData[idx + 2]})` : "#38bdf8",
          delay: (350 - x) / 350 * 0.45,
          isNext: hasNext
        });
      }
    }
  }
  morphProgress = 0;
}

let floatClock = 0;
function renderStage() {
  pCtx.clearRect(0, 0, 350, 350);
  floatClock += 0.03;
  const bobY = Math.sin(floatClock) * 7;

  if (morphProgress >= 1) {
    pCtx.drawImage(MODELS_3D[activeModelIdx], 0, bobY);
  } else {
    morphProgress += 0.028;
    for (let i = 0; i < shards.length; i++) {
      const s = shards[i];
      const localT = Math.max(0, Math.min(1, (morphProgress - s.delay) / 0.55));
      const ease = localT * localT * (3 - 2 * localT);
      const cx = s.isNext ? (s.sx + 90 * (1 - ease)) : (s.sx + (s.tx - s.sx) * ease);
      const cy = s.isNext ? (s.sy + (Math.sin(i) * 40) * (1 - ease)) : (s.sy + (s.ty - s.sy) * ease);
      const alpha = s.isNext ? ease : (1 - ease);
      if (alpha > 0.05) {
        pCtx.fillStyle = s.col;
        pCtx.globalAlpha = alpha;
        // خيوط متطايرة مائلة أثناء التلاشي مثل Trivus تماماً
        pCtx.fillRect(cx, cy + bobY, ease > 0.1 && ease < 0.9 ? 7 : 3.5, 2.2);
      }
    }
    pCtx.globalAlpha = 1;
  }
  requestAnimationFrame(renderStage);
}
renderStage();

const SYS_SLIDES = [
  { t: "🛡️ الحماية", d: "أحد يخرب؟ البوت يوقفه ويرجّع كل شي مثل ما كان." },
  { t: "📄 سجل القروب", d: "كل شي يصير في قروبك مكتوب ومرتب، ما يضيع شي." },
  { t: "🏛️ تأسيس النقابات", d: "تأسيس كامل للنقابة مع بوت الحسبة والفروع والرتب." },
  { t: "🎧 الصوتيات", d: "تشغيل الأغاني في الخلفية وبحث 16 صورة بالتحميل المباشر." },
  { t: "🎮 الألعاب والفعاليات", d: "ألعاب جماعية وفعاليات تفاعلية ترفع نشاط الأعضاء." },
  { t: "👑 القروبات الجاهزة", d: "قروبات مفعلة بأعضائها وقوانينها جاهزة للنقل الفوري." }
];
let sysIdx = 0, autoSysTimer = null;
function applySysSlide(i) {
  triggerShardMorph(i);
  document.querySelectorAll(".sys-ic").forEach((el, idx) => el.classList.toggle("act", idx === i));
  fadeContent.classList.add("fade-out");
  setTimeout(() => { sysTitle.textContent = SYS_SLIDES[i].t; sysDesc.textContent = SYS_SLIDES[i].d; fadeContent.classList.remove("fade-out"); }, 240);
  progFill.style.transition = "none"; progFill.style.width = "0%";
  setTimeout(() => { progFill.style.transition = "width 4.5s linear"; progFill.style.width = "100%"; }, 50);
}
function startAutoFade() { clearInterval(autoSysTimer); applySysSlide(sysIdx); autoSysTimer = setInterval(() => { sysIdx = (sysIdx + 1) % SYS_SLIDES.length; applySysSlide(sysIdx); }, 4500); }
function manualSys(i) { sysIdx = i; startAutoFade(); }
startAutoFade();

const ORBIT_NODES = [
  { icon: "F", title: "Faith", sub: "615 عضو", angle: 0 },
  { icon: "T", title: "Trust", sub: "1,096 عضو", angle: 1.05 },
  { icon: "⚔️", title: "الشادو", sub: "840 عضو", angle: 2.1 },
  { icon: "🚬", title: "عائلة أكاو", sub: "730 عضو", angle: 3.15 },
  { icon: "👑", title: "النخبة", sub: "547 عضو", angle: 4.2 },
  { icon: "⚡", title: "ساكاموتو", sub: "490 عضو", angle: 5.25 }
];
const orbitStage = document.getElementById("orbitStage");
const orbEls = ORBIT_NODES.map(n => {
  const d = document.createElement("div");
  d.className = "orb-node-3d";
  d.innerHTML = `<div class="ic-box">${n.icon}</div><b>${n.title}</b><div style="font-size:10px;color:#94a3b8">${n.sub}</div>`;
  orbitStage.appendChild(d);
  return { el: d, a: n.angle };
});
function animateDisc3D() {
  const rx = Math.min(295, window.innerWidth * 0.42), ry = 92;
  orbEls.forEach(item => {
    item.a += 0.007;
    const x = Math.cos(item.a) * rx, y = Math.sin(item.a) * ry;
    const depth = (Math.sin(item.a) + 1) / 2;
    item.el.style.transform = `translate(${x}px, ${y}px) scale(${0.68 + depth * 0.42})`;
    item.el.style.opacity = 0.35 + depth * 0.65;
    item.el.style.zIndex = Math.round(depth * 30);
  });
  requestAnimationFrame(animateDisc3D);
}
animateDisc3D();
