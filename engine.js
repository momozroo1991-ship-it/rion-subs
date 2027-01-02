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

/* =========================================================
   تأثير المجسمات المعدنية 3D + تبعثر الخيوط والشظايا (محمي ضد الكتابة العكسية)
   ========================================================= */
window.addEventListener('load', function() {
  setTimeout(function() {
    const oldCv = document.getElementById('particleCanvas');
    if (!oldCv) return;

    const cv = oldCv.cloneNode(false);
    oldCv.parentNode.replaceChild(cv, oldCv);
    const ctx = cv.getContext('2d');

    const W = cv.width = 460;
    const H = cv.height = 460;
    cv.style.width = '100%';
    cv.style.maxWidth = '440px';
    cv.style.height = 'auto';
    cv.style.transformStyle = 'preserve-3d';
    cv.style.willChange = 'transform';

    function createMetallicCanvas(idx) {
      const off = document.createElement('canvas');
      off.width = W; off.height = H;
      const c = off.getContext('2d');

      c.save();
      c.translate(W / 2, H / 2);
      c.scale(1.52, 1.52);
      c.fillStyle = '#ffffff';
      c.strokeStyle = '#ffffff';
      c.lineCap = 'round';
      c.lineJoin = 'round';

      if (idx === 0) {
        c.beginPath();
        c.moveTo(0, -108);
        c.bezierCurveTo(45, -95, 82, -92, 92, -85);
        c.lineTo(92, 5);
        c.bezierCurveTo(92, 65, 45, 98, 0, 118);
        c.bezierCurveTo(-45, 98, -92, 65, -92, 5);
        c.lineTo(-92, -85);
        c.bezierCurveTo(-82, -92, -45, -95, 0, -108);
        c.closePath();
        c.fill();
        c.globalCompositeOperation = 'destination-out';
        c.beginPath();
        c.moveTo(0, -78);
        c.bezierCurveTo(32, -68, 60, -66, 66, -60);
        c.lineTo(66, 2);
        c.bezierCurveTo(66, 46, 32, 72, 0, 88);
        c.bezierCurveTo(-32, 72, -66, 46, -66, 2);
        c.lineTo(-66, -60);
        c.bezierCurveTo(-60, -66, -32, -68, 0, -78);
        c.closePath();
        c.fill();
        c.globalCompositeOperation = 'source-over';
        c.fillRect(-8, -42, 16, 54);
        c.beginPath(); c.arc(0, 34, 9, 0, Math.PI * 2); c.fill();
      } else if (idx === 1) {
        c.beginPath();
        c.roundRect(-68, -95, 136, 190, 18);
        c.fill();
        c.globalCompositeOperation = 'destination-out';
        c.fillRect(-40, -55, 80, 14);
        c.fillRect(-40, -22, 80, 14);
        c.fillRect(-40, 11, 55, 14);
        c.globalCompositeOperation = 'source-over';
        c.beginPath(); c.roundRect(-82, 62, 164, 34, 17); c.fill();
      } else if (idx === 2) {
        c.beginPath();
        c.moveTo(0, -102); c.lineTo(105, -45); c.lineTo(-105, -45); c.closePath(); c.fill();
        c.fillRect(-92, -38, 184, 14);
        [-68, -23, 23, 68].forEach(px => c.fillRect(px - 11, -18, 22, 92));
        c.fillRect(-98, 80, 196, 16);
        c.fillRect(-108, 100, 216, 14);
      } else if (idx === 3) {
        const bars = [-72, -48, -24, 0, 24, 48, 72];
        const heights = [48, 95, 145, 185, 135, 85, 45];
        bars.forEach((bx, bi) => {
          c.beginPath();
          c.roundRect(bx - 8, -heights[bi] / 2, 16, heights[bi], 8);
          c.fill();
        });
      } else if (idx === 4) {
        c.beginPath();
        c.roundRect(-95, -52, 190, 104, 52);
        c.fill();
        c.globalCompositeOperation = 'destination-out';
        c.fillRect(-58, -8, 36, 12);
        c.fillRect(-46, -20, 12, 36);
        c.beginPath(); c.arc(42, -12, 9, 0, Math.PI * 2); c.fill();
        c.beginPath(); c.arc(62, 8, 9, 0, Math.PI * 2); c.fill();
        c.globalCompositeOperation = 'source-over';
      } else {
        c.beginPath();
        c.moveTo(-95, 65);
        c.lineTo(-105, -45);
        c.lineTo(-48, 12);
        c.lineTo(0, -75);
        c.lineTo(48, 12);
        c.lineTo(105, -45);
        c.lineTo(95, 65);
        c.closePath();
        c.fill();
        c.fillRect(-95, 76, 190, 18);
      }
      c.restore();

      c.globalCompositeOperation = 'source-in';
      const grad = c.createLinearGradient(50, 40, W - 50, H - 40);
      grad.addColorStop(0, '#f8fafc');
      grad.addColorStop(0.28, '#cbd5e1');
      grad.addColorStop(0.55, '#64748b');
      grad.addColorStop(0.82, '#38bdf8');
      grad.addColorStop(1, '#1e293b');
      c.fillStyle = grad;
      c.fillRect(0, 0, W, H);

      const imgData = c.getImageData(0, 0, W, H);
      const d = imgData.data;
      for (let i = 0; i < d.length; i += 4) {
        if (d[i + 3] > 0) {
          const n = (Math.random() - 0.5) * 30;
          d[i] = Math.min(255, Math.max(0, d[i] + n));
          d[i + 1] = Math.min(255, Math.max(0, d[i + 1] + n));
          d[i + 2] = Math.min(255, Math.max(0, d[i + 2] + n));
        }
      }
      c.putImageData(imgData, 0, 0);
      return off;
    }

    function extractPoints(canvas) {
      const d = canvas.getContext('2d').getImageData(0, 0, W, H).data;
      const pts = [];
      for (let y = 10; y < H - 10; y += 3) {
        for (let x = 10; x < W - 10; x += 3) {
          if (d[(y * W + x) * 4 + 3] > 80) pts.push([x, y]);
        }
      }
      return pts;
    }

    const MODELS = [0, 1, 2, 3, 4, 5].map(createMetallicCanvas);
    const POINTS = MODELS.map(extractPoints);

    const FIBER_COUNT = 4500;
    const fx0 = new Float32Array(FIBER_COUNT);
    const fy0 = new Float32Array(FIBER_COUNT);
    const fx1 = new Float32Array(FIBER_COUNT);
    const fy1 = new Float32Array(FIBER_COUNT);
    const fcx = new Float32Array(FIBER_COUNT);
    const fcy = new Float32Array(FIBER_COUNT);
    const fLen = new Float32Array(FIBER_COUNT);

    let curIdx = 0, nextIdx = 0, morphT = 0;
    let targetRotX = 0, targetRotY = 0, curRotX = 0, curRotY = 0;
    let mouseX = -999, mouseY = -999, hoverActive = false;

    const tempLayer = document.createElement('canvas');
    tempLayer.width = W; tempLayer.height = H;
    const tCtx = tempLayer.getContext('2d');

    window.addEventListener('mousemove', (e) => {
      const r = cv.getBoundingClientRect();
      if (!r.width) return;
      const normX = Math.max(-1, Math.min(1, (e.clientX - (r.left + r.width / 2)) / (window.innerWidth * 0.45)));
      const normY = Math.max(-1, Math.min(1, (e.clientY - (r.top + r.height / 2)) / (window.innerHeight * 0.45)));
      targetRotY = normX * 11;
      targetRotX = -normY * 10;

      mouseX = (e.clientX - r.left) * (W / r.width);
      mouseY = (e.clientY - r.top) * (H / r.height);
      hoverActive = (mouseX >= -40 && mouseX <= W + 40 && mouseY >= -40 && mouseY <= H + 40);
    });

    window.addEventListener('mouseleave', () => {
      hoverActive = false;
      targetRotX = 0;
      targetRotY = 0;
    });

    function startMorph(target) {
      if (target === curIdx && morphT === 0) return;
      const fromPts = POINTS[curIdx];
      const toPts = POINTS[target];
      nextIdx = target;

      for (let i = 0; i < FIBER_COUNT; i++) {
        const p0 = fromPts[(i * 7) % fromPts.length] || [W / 2, H / 2];
        const p1 = toPts[(i * 13) % toPts.length] || [W / 2, H / 2];
        fx0[i] = p0[0]; fy0[i] = p0[1];
        fx1[i] = p1[0]; fy1[i] = p1[1];

        const angle = (Math.sin(p0[0] * 0.02) + Math.cos(p0[1] * 0.02)) * Math.PI;
        const spread = 80 + Math.random() * 135;
        fcx[i] = (p0[0] + p1[0]) * 0.5 + Math.cos(angle) * spread;
        fcy[i] = (p0[1] + p1[1]) * 0.5 + Math.sin(angle) * spread;
        fLen[i] = 16 + Math.random() * 26;
      }
      morphT = 0.01;
    }

    const baseManual = window.manualSys;
    const lockedHandler = function(idx) {
      if (typeof baseManual === 'function') baseManual(idx);
      startMorph(idx % 6);
    };

    try {
      Object.defineProperty(window, 'manualSys', {
        get: () => lockedHandler,
        set: () => {}
      });
    } catch (e) {
      window.manualSys = lockedHandler;
    }

    document.querySelectorAll('.sys-ic').forEach((ic, idx) => {
      ic.addEventListener('click', () => startMorph(idx % 6));
    });

    setInterval(() => {
      const home = document.getElementById('s-home');
      if (home && home.classList.contains('act') && morphT === 0) {
        lockedHandler((curIdx + 1) % 6);
      }
    }, 4500);

    function frame(now) {
      requestAnimationFrame(frame);
      const home = document.getElementById('s-home');
      if (home && !home.classList.contains('act')) return;

      curRotX += (targetRotX - curRotX) * 0.06;
      curRotY += (targetRotY - curRotY) * 0.06;
      const floatY = Math.sin(now * 0.0022) * 6;
      cv.style.transform = 'perspective(850px) rotateX(' + curRotX.toFixed(2) + 'deg) rotateY(' + curRotY.toFixed(2) + 'deg) translateY(' + floatY.toFixed(1) + 'px)';

      ctx.clearRect(0, 0, W, H);

      if (morphT === 0) {
        tCtx.clearRect(0, 0, W, H);
        tCtx.globalCompositeOperation = 'source-over';
        tCtx.drawImage(MODELS[curIdx], 0, 0);

        const HOVER_R = 85;
        const HOVER_R2 = HOVER_R * HOVER_R;

        if (hoverActive) {
          tCtx.globalCompositeOperation = 'destination-out';
          const holeGrad = tCtx.createRadialGradient(mouseX, mouseY, 10, mouseX, mouseY, HOVER_R);
          holeGrad.addColorStop(0, 'rgba(0,0,0,0.95)');
          holeGrad.addColorStop(0.55, 'rgba(0,0,0,0.55)');
          holeGrad.addColorStop(1, 'rgba(0,0,0,0)');
          tCtx.fillStyle = holeGrad;
          tCtx.beginPath();
          tCtx.arc(mouseX, mouseY, HOVER_R, 0, Math.PI * 2);
          tCtx.fill();
        }

        ctx.save();
        ctx.shadowColor = 'rgba(0, 0, 0, 0.9)';
        ctx.shadowBlur = 32;
        ctx.shadowOffsetY = 18;
        ctx.drawImage(tempLayer, 0, 0);
        ctx.restore();

        if (hoverActive) {
          const pts = POINTS[curIdx];
          ctx.save();
          ctx.lineCap = 'round';
          ctx.lineWidth = 0.95;
          for (let k = 0; k < 2; k++) {
            ctx.strokeStyle = k === 0 ? 'rgba(241, 245, 249, 0.78)' : 'rgba(56, 189, 248, 0.82)';
            ctx.beginPath();
            for (let i = k; i < pts.length; i += 2) {
              const px = pts[i][0], py = pts[i][1];
              const dx = px - mouseX, dy = py - mouseY;
              const d2 = dx * dx + dy * dy;
              if (d2 < HOVER_R2) {
                const dist = Math.sqrt(d2) || 1;
                const factor = 1 - dist / HOVER_R;
                const push = factor * 16;
                const ang = Math.atan2(dy, dx) + Math.sin(now * 0.007 + i * 0.3) * 0.85;
                const sx = px + (dx / dist) * push;
                const sy = py + (dy / dist) * push;
                const len = 5 + factor * 11;
                ctx.moveTo(sx - Math.cos(ang) * len, sy - Math.sin(ang) * len);
                ctx.lineTo(sx + Math.cos(ang) * len, sy + Math.sin(ang) * len);
              }
            }
            ctx.stroke();
          }
          ctx.restore();
        }
      } else {
        morphT += 0.023;
        if (morphT >= 1) { curIdx = nextIdx; morphT = 0; return; }

        const t = morphT;
        const ease = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
        const burst = Math.sin(t * Math.PI);

        if (t < 0.25) {
          ctx.save();
          ctx.globalAlpha = 1 - (t / 0.25);
          ctx.drawImage(MODELS[curIdx], 0, 0);
          ctx.restore();
        } else if (t > 0.75) {
          ctx.save();
          ctx.globalAlpha = (t - 0.75) / 0.25;
          ctx.drawImage(MODELS[nextIdx], 0, 0);
          ctx.restore();
        }

        ctx.save();
        ctx.lineCap = 'round';
        ctx.lineWidth = 0.95;
        const colors = [
          'rgba(241, 245, 249, ' + (burst * 0.82).toFixed(2) + ')',
          'rgba(148, 163, 184, ' + (burst * 0.58).toFixed(2) + ')',
          'rgba(56, 189, 248, ' + (burst * 0.78).toFixed(2) + ')'
        ];

        for (let g = 0; g < 3; g++) {
          ctx.strokeStyle = colors[g];
          ctx.beginPath();
          for (let i = g; i < FIBER_COUNT; i += (g === 2 ? 4 : 2)) {
            const u = 1 - ease;
            const px = u * u * fx0[i] + 2 * u * ease * fcx[i] + ease * ease * fx1[i];
            const py = u * u * fy0[i] + 2 * u * ease * fcy[i] + ease * ease * fy1[i];
            const tx = 2 * u * (fcx[i] - fx0[i]) + 2 * ease * (fx1[i] - fcx[i]);
            const ty = 2 * u * (fcy[i] - fy0[i]) + 2 * ease * (fy1[i] - fcy[i]);
            const mag = Math.hypot(tx, ty) || 1;
            const len = fLen[i] * burst;
            const nx = (tx / mag) * len, ny = (ty / mag) * len;
            ctx.moveTo(px - nx, py - ny);
            ctx.quadraticCurveTo(px + ny * 0.25, py - nx * 0.25, px + nx, py + ny);
          }
          ctx.stroke();
        }
        ctx.restore();
      }
    }
    requestAnimationFrame(frame);
  }, 150);
});