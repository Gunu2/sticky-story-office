/* Sticky Story Living Virtual Office Simulation Engine
 * Real walking, sitting, working, coffee breaks, whiteboard sketching, and team huddles.
 */

const WORLD_W = 1120;
const WORLD_H = 680;

const canvas = document.getElementById("studioCanvas");
const ctx = canvas.getContext("2d");

let studioMood = "morning"; // morning | golden | night
let paused = false;
let tick = 0;
let selectedAgentId = "nova";
let videoFilter = "all";
let studioData = null;

// Walkable Corridor Spine Waypoints so agents walk around furniture naturally
const CORRIDOR_Y_TOP = 248;
const CORRIDOR_Y_BOT = 442;
const CORRIDOR_X_LEFT = 338;
const CORRIDOR_X_RIGHT = 720;

// Real Room Stations (seat coordinates + facing + interaction type)
const STATIONS = {
  writerDesk:    { x: 168, y: 158, sit: true,  face: 1,  room: "Writers' Alcove",   action: "SITTING_WORK",  prop: "script" },
  directorDesk:  { x: 528, y: 158, sit: true,  face: 1,  room: "3D Render Suite",   action: "SITTING_WORK",  prop: "clapper" },
  audioDesk:     { x: 928, y: 158, sit: true,  face: -1, room: "Sound Booth",       action: "SITTING_WORK",  prop: "headphones" },
  shortsDesk:    { x: 536, y: 544, sit: true,  face: 1,  room: "Shorts Studio",     action: "SITTING_WORK",  prop: "phone" },
  autopilotDesk: { x: 902, y: 544, sit: true,  face: 1,  room: "Autopilot Ops",     action: "SITTING_WORK",  prop: "tablet" },
  viralLabDesk:  { x: 650, y: 342, sit: true,  face: 1,  room: "Viral Research Lab",action: "SITTING_WORK",  prop: "tablet" },

  whiteboard:    { x: 438, y: 318, sit: false, face: 1,  room: "Storyboard Board",  action: "WHITEBOARD",    prop: "marker" },
  coffeeBar:     { x: 126, y: 520, sit: false, face: -1, room: "Coffee Bar",        action: "COFFEE_BREW",   prop: "mug" },
  loungeSofa1:   { x: 230, y: 584, sit: true,  face: 1,  room: "Studio Lounge",     action: "LOUNGE_SIT",    prop: "mug" },
  loungeSofa2:   { x: 294, y: 584, sit: true,  face: -1, room: "Studio Lounge",     action: "LOUNGE_SIT",    prop: "mug" },
  serverRack:    { x: 1038, y: 530, sit: false, face: 1, room: "Cloud Server Rack", action: "SERVER_CHECK",  prop: "tablet" },

  huddle0:       { x: 146, y: 344, sit: true,  face: 1,  room: "Huddle Table",      action: "MEETING",       prop: "script" },
  huddle1:       { x: 214, y: 312, sit: true,  face: 1,  room: "Huddle Table",      action: "MEETING",       prop: "none" },
  huddle2:       { x: 286, y: 312, sit: true,  face: -1, room: "Huddle Table",      action: "MEETING",       prop: "none" },
  huddle3:       { x: 214, y: 392, sit: true,  face: 1,  room: "Huddle Table",      action: "MEETING",       prop: "none" },
  huddle4:       { x: 286, y: 392, sit: true,  face: -1, room: "Huddle Table",      action: "MEETING",       prop: "tablet" },
  huddle5:       { x: 350, y: 352, sit: true,  face: -1, room: "Huddle Table",      action: "MEETING",       prop: "script" }
};

// Living Stick-Figure AI Studio Crew (6 Agents!)
const AGENTS = [
  {
    id: "zara",
    name: "Zara",
    gender: "female",
    role: "Viral Story Researcher (Billion-View Lab)",
    homeStation: "viralLabDesk",
    huddleSeat: "huddle5",
    color: "#d9385a",
    accessory: "scarf",
    sprintLabel: "Viral Bank (Ep. 7 Eiffel Next)",
    progress: 100,
    taskDesc: "Ep. 6 (The Great Emu War 1932) SUDAH DI-UPLOAD ke YouTube Studio! Sekarang Zara menyiapkan riset Ep. 7 (Pria yang Menjual Menara Eiffel 2x, 1925 — CTR 94%)!",
    workQuotes: ["Ep. 6 Emu War UPLOADED! 🎉", "Ep. 7: Jual Menara Eiffel 2x!", "669 views & 12 video aktif!", "Denver Short tembus 187 views!"],
    coffeeQuotes: ["Bawa ide Ep. 7 sambil ngopi ☕", "Trend heist & komedi sejarah naik!", "Shorts -> Full funnel 10x!"],
    meetingQuotes: ["Ep. 7 Victor Lustig pasti viral!", "Shorts Ep. 1-4 semua >100 views!", "Hook 3 detik wajib bikin penasaran!"],
    boardQuotes: ["Ep. 6 ✓ · Ep. 7 CTR 94%!", "Target: 10.000 views pertama!"]
  },
  {
    id: "nadia",
    name: "Nadia",
    gender: "female",
    role: "Story Writer & Fact Checker",
    homeStation: "writerDesk",
    huddleSeat: "huddle0",
    color: "#c45530",
    accessory: "scarf",
    sprintLabel: "Ep. 6 Done ✓ · Prep Ep. 7",
    progress: 100,
    taskDesc: "16 scene & 12 fakta sejarah Ep. 6 (The Great Emu War) sudah live di Studio! Mulai meriset arsip Paris 1925 untuk Ep. 7 (Victor Lustig).",
    workQuotes: ["Ep. 6 Emu War beres 100%! ✓", "Riset Paris 1925 untuk Ep. 7!", "Victor Lustig jual besi tua Eiffel!", "Hook 3 detik paling kocak!"],
    coffeeQuotes: ["Espresso dulu buat naskah Ep. 7 ☕", "Ide twist muncul pas ngopi!", "Refill kopi dulu~"],
    meetingQuotes: ["Ep. 6 sudah mendarat di Studio!", "Paris 1925 penuh intrik lucu!", "3-Act Ep. 7 lagi disusun!"],
    boardQuotes: ["Ep. 6: Emu 2 · Tentara 0 ✓", "Next: Paris 1925 Heist"]
  },
  {
    id: "raka",
    name: "Raka",
    gender: "male",
    role: "3D Cinema Director (Three.js)",
    homeStation: "directorDesk",
    huddleSeat: "huddle1",
    color: "#345c7d",
    accessory: "beret",
    sprintLabel: "Ep. 6 24fps Master Done ✓",
    progress: 100,
    taskDesc: "16 scene Full 16:9 24fps Ep. 6 (8,49 menit, 484 MB, zero error!) sudah rampung & di-upload! Siap desain dunia Paris 1925 untuk Ep. 7!",
    workQuotes: ["Master 24fps Ep. 6 100% beres! 🎬", "Zero H.264 error across 16 scenes!", "Siap bangun Menara Eiffel 3D!", "Audit 12 shot selalu wajib!"],
    coffeeQuotes: ["Istirahat habis render 16 scene ☕", "484 MB mulus tanpa cacat!", "Latte studio paling enak"],
    meetingQuotes: ["Truk Outback Ep. 6 mulus 24fps!", "Next: Hotel de Crillon Paris 3D!", "6 episode full sudah jadi!"],
    boardQuotes: ["Ep. 6: 16/16 scene CLEAN ✓", "Sketsa Menara Eiffel 3D..."]
  },
  {
    id: "sora",
    name: "Sora",
    gender: "female",
    role: "Audio & Lip-Sync Engineer",
    homeStation: "audioDesk",
    huddleSeat: "huddle2",
    color: "#7b4b8a",
    accessory: "headphones",
    sprintLabel: "Ep. 6 -14 LUFS Mastered ✓",
    progress: 100,
    taskDesc: "Narasi AndrewNeural + WordBoundary lip-sync + mastering -14 LUFS untuk Ep. 6 Full & Short sudah terverifikasi 100%!",
    workQuotes: ["Audio Ep. 6 -14 LUFS beres! 🎙️", "WordBoundary lip-sync presisi", "Full 8,49 mnt + Short 44,6 dtk ✓", "Zero robotic TTS verified"],
    coffeeQuotes: ["Teh hangat habis mastering ☕", "Break 2 menit dari booth~", "Cek musik jazz Paris untuk Ep. 7"],
    meetingQuotes: ["Tempo komedi Ep. 6 pas banget!", "Volume broadcast -14 LUFS aman!", "Zero suara robot!"],
    boardQuotes: ["Ep. 6 Audio QC: PASS ✓", "Cue musik Paris 1925!"]
  },
  {
    id: "bima",
    name: "Bima",
    gender: "male",
    role: "9:16 Shorts & Thumbnail Editor",
    homeStation: "shortsDesk",
    huddleSeat: "huddle3",
    color: "#2f7553",
    accessory: "hoodie",
    sprintLabel: "Ep. 6 Short & 3 Thumbs Live ✓",
    progress: 100,
    taskDesc: "Short 9:16 Native 3D Ep. 6 (44,6 dtk) + Thumbnail '10,000 BULLETS. BIRDS WON.' sudah di-upload Nova ke YouTube Studio!",
    workQuotes: ["Short Ep. 6 sudah di Studio! 🔥", "Thumb 'BIRDS WON.' CTR tinggi!", "4 Shorts lama tembus 100-187 views!", "Caption kuning selalu nge-pop!"],
    coffeeQuotes: ["Kopi es selebrasi Ep. 6 ☕", "6 Shorts 9:16 sudah lengkap!", "Siap edit Ep. 7 Eiffel Tower!"],
    meetingQuotes: ["Shorts bawa 93% views channel!", "Tautkan Related Video Ep. 6 ya!", "Short Ep. 6 pasti meledak!"],
    boardQuotes: ["Ep. 6 Short + 3 Thumbs ✓", "Target CTR > 8%!"]
  },
  {
    id: "nova",
    name: "Nova",
    gender: "female",
    role: "YouTube Autopilot & Comment Host AI",
    homeStation: "autopilotDesk",
    huddleSeat: "huddle4",
    color: "#c77d1a",
    accessory: "visor",
    sprintLabel: "Ep. 6 Uploaded · 12 Videos 🚀",
    progress: 100,
    taskDesc: "Run #47062131425 HIJAU dalam 54 detik! Ep. 6 Full + Short + Thumbnail + SRT otomatis mendarat di YouTube Studio (private, siap 1-klik publish)!",
    workQuotes: ["Ep. 6 Full + Short UPLOADED! 🚀", "669 views · 12 video di Studio!", "Komen penonton dibalas otomatis ✓", "Email otomatis hanya jika error!"],
    coffeeQuotes: ["Charging habis upload 514 MB ⚡", "Cron harian 100% HIJAU!", "Server cloud dingin & aman"],
    meetingQuotes: ["Ep. 6 siap 1-klik Publish!", "Cron 22:00 WIB standby!", "Data live Dec 3 tersinkron!"],
    boardQuotes: ["Target: 1.000 Subs!", "Ep. 6 ID: IdCtLLH-ds8 ✓"]
  }
];

// Initialize runtime agent state (mix of sitting/working, walking, and coffee bar immediately on load!)
AGENTS.forEach((a, idx) => {
  const st = STATIONS[a.homeStation];
  a.x = st.x;
  a.y = st.y;
  a.face = st.face;
  a.state = "SITTING_WORK";
  a.stationKey = a.homeStation;
  a.path = [];
  a.speed = 1.65 + (idx % 3) * 0.14;
  a.timer = 140 + idx * 65;
  a.bubble = a.workQuotes[0];
  a.bubbleTimer = 260;
  a.carryProp = st.prop;
  a.walkPhase = idx * 1.1;
  a.workPhase = idx * 0.8;
});

// Start Zara walking to pitch Ep. 7 to Nadia, and Bima celebrating Ep. 6 at the Coffee Bar!
AGENTS[0].x = 438;
AGENTS[0].y = 318;
sendAgentToStation(AGENTS[0], "viralLabDesk", "Ep. 6 beres! Lanjut pitch Ep. 7 Eiffel Tower! 🔥");
AGENTS[4].x = 126;
AGENTS[4].y = 520;
AGENTS[4].state = "COFFEE_BREW";
AGENTS[4].stationKey = "coffeeBar";
AGENTS[4].timer = 110;
AGENTS[4].bubble = "Kopi selebrasi Short Ep. 6 sudah di Studio! ☕";

// Studio Cat "Ink" — sleeps on lounge rug and occasionally wanders!
const STUDIO_CAT = {
  x: 170,
  y: 616,
  tx: 170,
  ty: 616,
  state: "SLEEP", // SLEEP | WALK
  timer: 320,
  face: 1,
  phase: 0
};

// Steam particles for coffee machine & mugs
const STEAM = Array.from({ length: 14 }, (_, i) => ({
  x: 112 + (i % 3) * 7,
  y: 492 - (i * 5) % 24,
  life: (i * 19) % 100
}));

// Click ripples on studio floor
const RIPPLES = [];

function logActivity(msg) {
  const el = document.getElementById("activityFeed");
  if (el) el.textContent = msg;
}

// Smart corridor pathbuilder so agents walk around desks & huddle table
function buildPath(sx, sy, tx, ty) {
  const pts = [];
  const startCorridorY = sy < 350 ? CORRIDOR_Y_TOP : CORRIDOR_Y_BOT;
  const endCorridorY = ty < 350 ? CORRIDOR_Y_TOP : CORRIDOR_Y_BOT;

  if (Math.hypot(tx - sx, ty - sy) < 95) {
    pts.push({ x: tx, y: ty });
    return pts;
  }

  // Exit current zone to nearest horizontal walkway
  pts.push({ x: sx, y: startCorridorY });

  // If crossing between upper and lower studio halves, use central aisles
  if (startCorridorY !== endCorridorY) {
    const aisleX = Math.abs(sx - CORRIDOR_X_LEFT) + Math.abs(tx - CORRIDOR_X_LEFT) <
                   Math.abs(sx - CORRIDOR_X_RIGHT) + Math.abs(tx - CORRIDOR_X_RIGHT)
                   ? CORRIDOR_X_LEFT : CORRIDOR_X_RIGHT;
    pts.push({ x: aisleX, y: startCorridorY });
    pts.push({ x: aisleX, y: endCorridorY });
  }

  pts.push({ x: tx, y: endCorridorY });
  pts.push({ x: tx, y: ty });
  return pts;
}

function sendAgentToStation(agent, stationKey, customBubble) {
  const st = STATIONS[stationKey];
  if (!st) return;
  agent.targetStation = stationKey;
  agent.path = buildPath(agent.x, agent.y, st.x, st.y);
  agent.state = "WALKING";
  agent.bubble = customBubble || `Menuju ${st.room}...`;
  agent.bubbleTimer = 170;
  logActivity(`${agent.name} berjalan menuju ${st.room}.`);
  updateInspectorUI();
  renderRoster();
}

function sendAgentToPoint(agent, tx, ty) {
  const clampedX = Math.max(54, Math.min(WORLD_W - 54, tx));
  const clampedY = Math.max(122, Math.min(WORLD_H - 42, ty));
  agent.targetStation = null;
  agent.stationKey = null;
  agent.path = [{ x: clampedX, y: clampedY }];
  agent.state = "WALKING";
  agent.bubble = "Otw ke sana!";
  agent.bubbleTimer = 140;
  RIPPLES.push({ x: clampedX, y: clampedY, r: 4, alpha: 0.9 });
  logActivity(`${agent.name} berjalan ke titik yang kamu klik.`);
  updateInspectorUI();
  renderRoster();
}

function pickQuote(list) {
  return list[Math.floor(Math.random() * list.length)];
}

function updateAgents() {
  AGENTS.forEach((a) => {
    a.workPhase += 0.08;
    if (a.bubbleTimer > 0) a.bubbleTimer--;

    if (a.state === "WALKING") {
      if (a.path.length === 0) {
        if (a.targetStation && STATIONS[a.targetStation]) {
          const st = STATIONS[a.targetStation];
          a.stationKey = a.targetStation;
          a.face = st.face;
          a.state = st.action;
          a.carryProp = st.prop;
          a.timer = 260 + Math.floor(Math.random() * 240);
          if (st.action === "SITTING_WORK") a.bubble = pickQuote(a.workQuotes);
          else if (st.action === "COFFEE_BREW" || st.action === "LOUNGE_SIT") a.bubble = pickQuote(a.coffeeQuotes);
          else if (st.action === "MEETING") a.bubble = pickQuote(a.meetingQuotes);
          else if (st.action === "WHITEBOARD") a.bubble = pickQuote(a.boardQuotes);
          else a.bubble = "Cek status server ✓";
          a.bubbleTimer = 210;
          logActivity(`${a.name} kini ${humanState(a.state)} di ${st.room}.`);
        } else {
          a.state = "STANDING";
          a.timer = 180;
          a.bubble = "Siap menerima tugas!";
          a.bubbleTimer = 160;
        }
        updateInspectorUI();
        renderRoster();
      } else {
        const next = a.path[0];
        const dx = next.x - a.x;
        const dy = next.y - a.y;
        const dist = Math.hypot(dx, dy);
        if (Math.abs(dx) > 1.2) a.face = dx >= 0 ? 1 : -1;
        if (dist <= a.speed + 0.5) {
          a.x = next.x;
          a.y = next.y;
          a.path.shift();
        } else {
          a.x += (dx / dist) * a.speed;
          a.y += (dy / dist) * a.speed;
          a.walkPhase += 0.24;
        }
      }
      return;
    }

    // Active work progress slowly ticks while sitting & working
    if (a.state === "SITTING_WORK" && tick % 90 === 0) {
      a.progress = a.progress >= 99 ? 45 : a.progress + 1;
      if (a.id === selectedAgentId) updateInspectorUI();
    }

    // Autonomous realistic studio behavior cycle
    a.timer--;
    if (a.timer <= 0) {
      if (a.state === "COFFEE_BREW") {
        // After brewing coffee, either sit on lounge sofa or return to desk with mug
        const sofa = Math.random() < 0.5 ? "loungeSofa1" : "loungeSofa2";
        sendAgentToStation(a, Math.random() < 0.55 ? sofa : a.homeStation, "Kopi siap ☕");
      } else if (a.state === "LOUNGE_SIT" || a.state === "WHITEBOARD" || a.state === "SERVER_CHECK" || a.state === "STANDING") {
        sendAgentToStation(a, a.homeStation, "Balik ke meja kerja!");
      } else if (a.state === "MEETING") {
        sendAgentToStation(a, a.homeStation, "Siap eksekusi!");
      } else {
        // Currently at home desk -> decide next organic studio activity
        const roll = Math.random();
        if (roll < 0.36) {
          a.bubble = pickQuote(a.workQuotes);
          a.bubbleTimer = 210;
          a.timer = 220 + Math.floor(Math.random() * 160);
        } else if (roll < 0.62) {
          sendAgentToStation(a, "coffeeBar", "Ambil kopi dulu ☕");
        } else if (roll < 0.80) {
          sendAgentToStation(a, a.id === "nova" ? "serverRack" : "whiteboard", a.id === "nova" ? "Cek Cloud Server..." : "Cek Storyboard!");
        } else {
          sendAgentToStation(a, a.huddleSeat, "Diskusi Ep. 7 Eiffel yuk!");
        }
      }
    }
  });

  // Update Studio Cat "Ink"
  STUDIO_CAT.phase += 0.06;
  if (STUDIO_CAT.state === "SLEEP") {
    STUDIO_CAT.timer--;
    if (STUDIO_CAT.timer <= 0) {
      const spots = [{ x: 170, y: 616 }, { x: 355, y: 618 }, { x: 430, y: 465 }, { x: 688, y: 268 }];
      const pick = spots[Math.floor(Math.random() * spots.length)];
      STUDIO_CAT.tx = pick.x;
      STUDIO_CAT.ty = pick.y;
      STUDIO_CAT.state = "WALK";
    }
  } else {
    const dx = STUDIO_CAT.tx - STUDIO_CAT.x;
    const dy = STUDIO_CAT.ty - STUDIO_CAT.y;
    const d = Math.hypot(dx, dy);
    if (Math.abs(dx) > 0.5) STUDIO_CAT.face = dx >= 0 ? 1 : -1;
    if (d < 1.2) {
      STUDIO_CAT.state = "SLEEP";
      STUDIO_CAT.timer = 300 + Math.floor(Math.random() * 260);
    } else {
      STUDIO_CAT.x += (dx / d) * 0.75;
      STUDIO_CAT.y += (dy / d) * 0.75;
    }
  }

  // Update steam & floor ripples
  STEAM.forEach((p) => {
    p.life = (p.life + 1.2) % 100;
  });
  for (let i = RIPPLES.length - 1; i >= 0; i--) {
    RIPPLES[i].r += 1.4;
    RIPPLES[i].alpha -= 0.035;
    if (RIPPLES[i].alpha <= 0) RIPPLES.splice(i, 1);
  }
}

function humanState(st) {
  const map = {
    WALKING: "Walking",
    SITTING_WORK: "Sitting & Working",
    MEETING: "In Huddle",
    COFFEE_BREW: "Brewing Coffee",
    LOUNGE_SIT: "Coffee Break",
    WHITEBOARD: "Sketching Board",
    SERVER_CHECK: "Checking Server",
    STANDING: "Standing By"
  };
  return map[st] || st;
}

// ============================================================
// WARM ARCHITECTURAL STUDIO FLOOR RENDERER
// ============================================================
function getPalette() {
  if (studioMood === "golden") {
    return {
      wall: "#e5d3b7",
      floor: "#dfcaa8",
      plank: "rgba(138, 97, 56, 0.13)",
      sun: "rgba(255, 191, 94, 0.24)",
      ambient: "rgba(186, 102, 42, 0.08)",
      windowSky: "#f5b873",
      lampGlow: 0.45
    };
  }
  if (studioMood === "night") {
    return {
      wall: "#2d2a32",
      floor: "#3c352f",
      plank: "rgba(20, 16, 12, 0.24)",
      sun: "rgba(120, 162, 220, 0.07)",
      ambient: "rgba(16, 18, 28, 0.22)",
      windowSky: "#1f2e47",
      lampGlow: 0.92
    };
  }
  return {
    wall: "#ede4d3",
    floor: "#e6d8be",
    plank: "rgba(148, 118, 82, 0.12)",
    sun: "rgba(255, 245, 210, 0.34)",
    ambient: "rgba(0, 0, 0, 0)",
    windowSky: "#b8dcf2",
    lampGlow: 0.16
  };
}

function drawRoundedRect(x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function drawFloorAndWalls(pal) {
  // Floor base
  ctx.fillStyle = pal.floor;
  ctx.fillRect(0, 0, WORLD_W, WORLD_H);

  // Subtle horizontal oak floorboard lines
  ctx.strokeStyle = pal.plank;
  ctx.lineWidth = 1;
  for (let y = 84; y < WORLD_H; y += 26) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(WORLD_W, y);
    ctx.stroke();
  }

  // Top studio back wall
  ctx.fillStyle = pal.wall;
  ctx.fillRect(0, 0, WORLD_W, 84);
  ctx.fillStyle = "rgba(34,28,24,0.14)";
  ctx.fillRect(0, 82, WORLD_W, 4);

  // 3 Wide Sunlit Studio Windows on top wall
  const windows = [90, 445, 815];
  windows.forEach((wx) => {
    ctx.fillStyle = "#5a4635";
    drawRoundedRect(wx - 4, 14, 198, 52, 6);
    ctx.fill();
    ctx.fillStyle = pal.windowSky;
    ctx.fillRect(wx, 18, 190, 44);
    // Window panes
    ctx.strokeStyle = "#5a4635";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(wx + 63, 18); ctx.lineTo(wx + 63, 62);
    ctx.moveTo(wx + 126, 18); ctx.lineTo(wx + 126, 62);
    ctx.stroke();

    // Diagonal sunbeams across studio floor
    ctx.fillStyle = pal.sun;
    ctx.beginPath();
    ctx.moveTo(wx, 84);
    ctx.lineTo(wx + 190, 84);
    ctx.lineTo(wx + 245, 228);
    ctx.lineTo(wx + 55, 228);
    ctx.closePath();
    ctx.fill();
  });

  // Wall Clock (Real Time!)
  const now = new Date();
  const cx = 368, cy = 44;
  ctx.fillStyle = "#fffdf8";
  ctx.strokeStyle = "#4d3c2e";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy, 20, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  const hrA = ((now.getHours() % 12) + now.getMinutes() / 60) * (Math.PI / 6) - Math.PI / 2;
  const minA = (now.getMinutes() / 60) * Math.PI * 2 - Math.PI / 2;
  ctx.strokeStyle = "#221c18";
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(hrA) * 10, cy + Math.sin(hrA) * 10);
  ctx.stroke();
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(minA) * 14, cy + Math.sin(minA) * 14);
  ctx.stroke();

  // Subtle room rugs & zone floor mats
  // Writers' rug
  ctx.fillStyle = "rgba(196, 85, 48, 0.12)";
  drawRoundedRect(52, 100, 272, 124, 16);
  ctx.fill();
  // 3D Cinema rug
  ctx.fillStyle = "rgba(52, 92, 125, 0.12)";
  drawRoundedRect(410, 100, 278, 124, 16);
  ctx.fill();
  // Sound booth enclosed acoustic floor + glass partition
  ctx.fillStyle = "rgba(62, 53, 72, 0.18)";
  drawRoundedRect(780, 96, 294, 134, 14);
  ctx.fill();
  ctx.strokeStyle = "rgba(123, 75, 138, 0.45)";
  ctx.lineWidth = 2.5;
  ctx.stroke();
  // Huddle rug
  ctx.fillStyle = "rgba(199, 125, 26, 0.12)";
  drawRoundedRect(64, 272, 412, 152, 20);
  ctx.fill();
  // Coffee & Lounge warm sage rug
  ctx.fillStyle = "rgba(47, 117, 83, 0.14)";
  drawRoundedRect(44, 466, 332, 186, 18);
  ctx.fill();
  // Shorts Studio rug
  ctx.fillStyle = "rgba(47, 117, 83, 0.10)";
  drawRoundedRect(422, 468, 270, 182, 16);
  ctx.fill();
  // Autopilot Ops rug
  ctx.fillStyle = "rgba(199, 125, 26, 0.13)";
  drawRoundedRect(764, 468, 314, 182, 16);
  ctx.fill();

  // Central Gallery / Reference Bookshelf & Water Cooler Rug
  ctx.fillStyle = "rgba(52, 92, 125, 0.08)";
  drawRoundedRect(530, 294, 520, 120, 16);
  ctx.fill();

  // Room name floor plaques (placed cleanly at bottom-left of each rug so speech bubbles never overlap)
  const labels = [
    ["WRITERS' ALCOVE", 68, 217],
    ["3D CINEMA SUITE", 426, 217],
    ["SOUND & LIP-SYNC BOOTH", 796, 223],
    ["HUDDLE & STORYBOARD", 82, 415],
    ["STUDIO ARCHIVE & WATER BAR", 548, 405],
    ["COFFEE BAR & LOUNGE", 60, 643],
    ["9:16 SHORTS BAY", 438, 641],
    ["YOUTUBE AUTOPILOT OPS", 780, 641]
  ];
  ctx.font = "700 10px 'JetBrains Mono', monospace";
  ctx.fillStyle = studioMood === "night" ? "rgba(255,248,236,0.58)" : "rgba(68,54,40,0.62)";
  labels.forEach(([txt, x, y]) => ctx.fillText(txt, x, y));
}

function drawPlant(x, y) {
  // Terracotta pot
  ctx.fillStyle = "#b85d3b";
  ctx.beginPath();
  ctx.arc(x, y, 13, 0, Math.PI * 2);
  ctx.fill();
  // Monstera leaves
  const leaves = [[-10, -8], [10, -7], [0, -13], [-7, 6], [9, 6]];
  ctx.fillStyle = "#2f7553";
  leaves.forEach(([lx, ly]) => {
    ctx.beginPath();
    ctx.ellipse(x + lx, y + ly, 8, 5, Math.atan2(ly, lx), 0, Math.PI * 2);
    ctx.fill();
  });
}

function drawChair(x, y, color = "#6d5846") {
  ctx.fillStyle = "rgba(0,0,0,0.12)";
  ctx.beginPath();
  ctx.ellipse(x, y + 10, 15, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = color;
  drawRoundedRect(x - 13, y - 10, 26, 20, 7);
  ctx.fill();
  ctx.strokeStyle = "#3a2e25";
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

function drawDeskUnit(x, y, w, h, screenType, pal) {
  // Desk shadow
  ctx.fillStyle = "rgba(34,28,24,0.14)";
  drawRoundedRect(x + 4, y + 6, w, h, 8);
  ctx.fill();
  // Warm oak tabletop
  ctx.fillStyle = "#c99f6b";
  ctx.strokeStyle = "#7a5b39";
  ctx.lineWidth = 2;
  drawRoundedRect(x, y, w, h, 8);
  ctx.fill();
  ctx.stroke();

  // Monitor / Workstation props
  if (screenType === "writer") {
    // Laptop + manuscript stack
    ctx.fillStyle = "#2a2726";
    drawRoundedRect(x + 28, y + 10, 44, 24, 4);
    ctx.fill();
    ctx.fillStyle = "#f9f4e8";
    ctx.fillRect(x + 32, y + 14, 36, 16);
    ctx.fillStyle = "#c45530";
    ctx.fillRect(x + 35, y + 17, 22, 2);
    ctx.fillRect(x + 35, y + 22, 28, 2);
    // Paper stack
    ctx.fillStyle = "#fffdf8";
    ctx.fillRect(x + 86, y + 12, 22, 28);
    ctx.strokeStyle = "#b9aa96";
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 86, y + 12, 22, 28);
  } else if (screenType === "3d") {
    // Dual monitors with spinning wireframe 3D cube
    ctx.fillStyle = "#1e2731";
    drawRoundedRect(x + 14, y + 8, 46, 26, 4);
    ctx.fill();
    drawRoundedRect(x + 66, y + 8, 46, 26, 4);
    ctx.fill();
    // Animated 3D viewport line
    const spin = Math.sin(tick * 0.06) * 10;
    ctx.strokeStyle = "#6cc4e8";
    ctx.lineWidth = 1.6;
    ctx.strokeRect(x + 24 + spin * 0.3, y + 14, 18, 14);
    ctx.strokeStyle = "#f2b84b";
    ctx.beginPath();
    ctx.moveTo(x + 74, y + 26);
    ctx.lineTo(x + 88, y + 14);
    ctx.lineTo(x + 102, y + 26);
    ctx.closePath();
    ctx.stroke();
  } else if (screenType === "audio") {
    // Audio console + animated EQ waveform
    ctx.fillStyle = "#231d29";
    drawRoundedRect(x + 18, y + 10, 68, 26, 4);
    ctx.fill();
    for (let i = 0; i < 10; i++) {
      const barH = 4 + Math.abs(Math.sin(tick * 0.18 + i * 0.7)) * 14;
      ctx.fillStyle = i % 2 === 0 ? "#c084fc" : "#4ade80";
      ctx.fillRect(x + 24 + i * 6, y + 32 - barH, 3.5, barH);
    }
    // Mic boom stand
    ctx.strokeStyle = "#3a3538";
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(x + 102, y + 34);
    ctx.lineTo(x + 92, y + 14);
    ctx.stroke();
    ctx.fillStyle = "#221c18";
    ctx.beginPath();
    ctx.arc(x + 90, y + 12, 5, 0, Math.PI * 2);
    ctx.fill();
  } else if (screenType === "shorts") {
    // Vertical 9:16 portrait editing monitor + timeline screen
    ctx.fillStyle = "#1c2421";
    drawRoundedRect(x + 22, y + 6, 22, 34, 4);
    ctx.fill();
    ctx.fillStyle = "#34d399";
    ctx.fillRect(x + 25, y + 10, 16, 18);
    ctx.fillStyle = "#fbbf24";
    ctx.fillRect(x + 25, y + 30, 16, 6);
    // Horizontal timeline monitor
    ctx.fillStyle = "#1c2421";
    drawRoundedRect(x + 54, y + 12, 54, 24, 4);
    ctx.fill();
    const playX = x + 58 + ((tick * 0.6) % 44);
    ctx.fillStyle = "#2f7553";
    ctx.fillRect(x + 58, y + 18, 44, 5);
    ctx.fillStyle = "#c45530";
    ctx.fillRect(x + 58, y + 26, 36, 4);
    ctx.strokeStyle = "#fff";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(playX, y + 15); ctx.lineTo(playX, y + 33);
    ctx.stroke();
  } else if (screenType === "autopilot") {
    // Live YouTube Analytics & OAuth Green Heartbeat Screen
    ctx.fillStyle = "#1d2226";
    drawRoundedRect(x + 16, y + 8, 88, 28, 4);
    ctx.fill();
    ctx.strokeStyle = "#4ade80";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x + 22, y + 30);
    ctx.lineTo(x + 38, y + 25);
    ctx.lineTo(x + 54, y + 27);
    ctx.lineTo(x + 72, y + 16);
    ctx.lineTo(x + 96, y + 12);
    ctx.stroke();
    ctx.fillStyle = "#4ade80";
    ctx.beginPath();
    ctx.arc(x + 96, y + 12, 3, 0, Math.PI * 2);
    ctx.fill();
  }

  // Warm Desk Lamp Glow (stronger in Golden Hour & Night Shift!)
  if (pal.lampGlow > 0.1) {
    const grd = ctx.createRadialGradient(x + w - 14, y + 14, 4, x + w - 14, y + 14, 56);
    grd.addColorStop(0, `rgba(255, 212, 130, ${pal.lampGlow * 0.6})`);
    grd.addColorStop(1, "rgba(255, 212, 130, 0)");
    ctx.fillStyle = grd;
    ctx.beginPath();
    ctx.arc(x + w - 14, y + 14, 56, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawOfficeFurniture(pal) {
  // 1. Writers' Alcove Desk + Cork Mystery Pinboard
  drawChair(168, 158, "#9c4b32");
  drawDeskUnit(106, 174, 128, 44, "writer", pal);
  // Corkboard on right side of Writers' Alcove
  ctx.fillStyle = "#b58453";
  ctx.strokeStyle = "#6c4a2a";
  ctx.lineWidth = 2;
  drawRoundedRect(256, 124, 54, 42, 4);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#fff6c2";
  ctx.fillRect(263, 131, 13, 12);
  ctx.fillRect(286, 144, 15, 13);
  ctx.strokeStyle = "#c45530";
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(270, 137); ctx.lineTo(293, 150);
  ctx.stroke();

  // 2. 3D Cinema Render Suite
  drawChair(528, 158, "#345c7d");
  drawDeskUnit(464, 174, 128, 44, "3d", pal);

  // 3. Sound & Lip-Sync Booth
  drawChair(928, 158, "#6f497c");
  drawDeskUnit(864, 174, 124, 44, "audio", pal);

  // 4. Huddle Conference Table + 5 Chairs + Storyboard Whiteboard
  const huddleChairs = [
    [146, 344], [214, 312], [286, 312], [214, 392], [286, 392]
  ];
  huddleChairs.forEach(([cx, cy]) => drawChair(cx, cy, "#7d644d"));
  // Oval oak conference table
  ctx.fillStyle = "rgba(34,28,24,0.13)";
  ctx.beginPath();
  ctx.ellipse(252, 357, 74, 34, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#d5ad7b";
  ctx.strokeStyle = "#7a5b39";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(250, 352, 74, 34, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Storyboard sketches on table
  ctx.fillStyle = "#fffdf8";
  ctx.fillRect(222, 340, 22, 16);
  ctx.fillRect(256, 346, 24, 15);
  ctx.strokeStyle = "#c45530";
  ctx.lineWidth = 1;
  ctx.strokeRect(222, 340, 22, 16);

  // Standing Whiteboard right next to Huddle Table
  ctx.fillStyle = "#fffdf8";
  ctx.strokeStyle = "#5c4d3e";
  ctx.lineWidth = 3;
  drawRoundedRect(408, 286, 58, 46, 5);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#c45530";
  ctx.fillRect(416, 296, 26, 3);
  ctx.fillStyle = "#345c7d";
  ctx.fillRect(416, 305, 38, 3);
  ctx.fillStyle = "#2f7553";
  ctx.fillRect(416, 314, 30, 3);

  // 4b. Central Viral Research Lab (Zara's Desk!), Episode Display & Water Cooler
  drawChair(650, 342, "#d9385a");
  drawDeskUnit(588, 358, 126, 42, "autopilot", pal);

  // Episode 1-4 Mini Wall Display Table (showing published episodes!)
  ctx.fillStyle = "#f9f4e8";
  ctx.strokeStyle = "#8a7054";
  ctx.lineWidth = 2;
  drawRoundedRect(756, 312, 168, 52, 8);
  ctx.fill();
  ctx.stroke();
  const epBadges = [["EP1", "#2f7553"], ["EP2", "#345c7d"], ["EP3", "#c45530"], ["EP4", "#c77d1a"]];
  epBadges.forEach(([lbl, col], ei) => {
    ctx.fillStyle = col;
    drawRoundedRect(768 + ei * 38, 322, 32, 22, 4);
    ctx.fill();
    ctx.fillStyle = "#fffdf8";
    ctx.font = "700 9px 'JetBrains Mono', monospace";
    ctx.textAlign = "center";
    ctx.fillText(lbl, 784 + ei * 38, 336);
  });
  ctx.textAlign = "left";
  ctx.fillStyle = "#685d53";
  ctx.font = "600 9px 'Plus Jakarta Sans', sans-serif";
  ctx.fillText("6 Episodes + 6 Shorts Live · Ep. 7 Next", 768, 357);

  // Water Cooler
  ctx.fillStyle = "#eef6fb";
  ctx.strokeStyle = "#5f7d95";
  ctx.lineWidth = 1.8;
  drawRoundedRect(962, 316, 28, 34, 6);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#7cc4f0";
  ctx.beginPath();
  ctx.arc(976, 325, 9, 0, Math.PI * 2);
  ctx.fill();

  // 5. Coffee Bar & Studio Lounge (Bottom Left)
  // Espresso counter
  ctx.fillStyle = "#8d6443";
  ctx.strokeStyle = "#5a3d27";
  ctx.lineWidth = 2;
  drawRoundedRect(62, 498, 96, 34, 6);
  ctx.fill();
  ctx.stroke();
  // Espresso machine
  ctx.fillStyle = "#332d2b";
  drawRoundedRect(98, 490, 32, 22, 4);
  ctx.fill();
  ctx.fillStyle = "#e6533c";
  ctx.fillRect(102, 494, 8, 5);
  // Rising espresso steam wisps
  STEAM.forEach((p) => {
    const a = (1 - p.life / 100) * 0.45;
    ctx.fillStyle = `rgba(255,255,255,${a})`;
    ctx.beginPath();
    ctx.arc(p.x + Math.sin(tick * 0.05 + p.life) * 3, 490 - p.life * 0.28, 3.2, 0, Math.PI * 2);
    ctx.fill();
  });

  // Cozy Sage Lounge Sofa
  ctx.fillStyle = "#4c7d63";
  ctx.strokeStyle = "#2c4d3b";
  ctx.lineWidth = 2;
  drawRoundedRect(198, 574, 128, 44, 12);
  ctx.fill();
  ctx.stroke();
  // Sofa backrest
  ctx.fillStyle = "#3a654e";
  drawRoundedRect(198, 602, 128, 16, 8);
  ctx.fill();

  // 6. Shorts Editing Bay (Bottom Center)
  drawChair(536, 544, "#2f7553");
  drawDeskUnit(476, 560, 124, 44, "shorts", pal);

  // 7. YouTube Autopilot Ops & Cloud Server Rack (Bottom Right)
  drawChair(902, 544, "#b8751d");
  drawDeskUnit(836, 560, 124, 44, "autopilot", pal);
  // Tall Cloud Server Rack
  ctx.fillStyle = "#23262b";
  ctx.strokeStyle = "#484f59";
  ctx.lineWidth = 2;
  drawRoundedRect(1008, 492, 52, 92, 6);
  ctx.fill();
  ctx.stroke();
  for (let row = 0; row < 5; row++) {
    ctx.fillStyle = "#323841";
    ctx.fillRect(1015, 502 + row * 16, 38, 10);
    const blink = ((Math.floor(tick / 14) + row) % 3) === 0;
    ctx.fillStyle = blink ? "#4ade80" : "#15803d";
    ctx.beginPath();
    ctx.arc(1022, 507 + row * 16, 2.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = row === 2 ? "#fbbf24" : "#38bdf8";
    ctx.beginPath();
    ctx.arc(1031, 507 + row * 16, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Plants around studio corners
  drawPlant(66, 134);
  drawPlant(664, 134);
  drawPlant(1046, 134);
  drawPlant(384, 594);
  drawPlant(720, 616);
}

function drawStudioCat() {
  const c = STUDIO_CAT;
  ctx.save();
  ctx.translate(c.x, c.y);
  ctx.scale(c.face, 1);

  // Shadow
  ctx.fillStyle = "rgba(0,0,0,0.14)";
  ctx.beginPath();
  ctx.ellipse(0, 8, 12, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Body
  ctx.fillStyle = "#2b2623";
  ctx.beginPath();
  ctx.ellipse(0, 2, c.state === "SLEEP" ? 11 : 10, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  // Head + pointy ears
  ctx.beginPath();
  ctx.arc(8, -3, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(4, -7); ctx.lineTo(6, -13); ctx.lineTo(9, -8);
  ctx.moveTo(9, -8); ctx.lineTo(12, -13); ctx.lineTo(13, -6);
  ctx.fill();

  // Animated flicking tail
  const wag = Math.sin(c.phase * 1.4) * 5;
  ctx.strokeStyle = "#2b2623";
  ctx.lineWidth = 2.6;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(-10, 1);
  ctx.quadraticCurveTo(-18, -4 + wag, -14, -12 + wag * 0.5);
  ctx.stroke();

  if (c.state === "SLEEP") {
    ctx.scale(c.face, 1); // unflip text
    ctx.fillStyle = studioMood === "night" ? "#f5e9d6" : "#685d53";
    ctx.font = "700 9px 'JetBrains Mono', monospace";
    const zBob = Math.sin(c.phase) * 2;
    ctx.fillText("z", 12, -12 + zBob);
  }
  ctx.restore();
}

function drawStickAgent(a) {
  const isSel = a.id === selectedAgentId;
  const isWalking = a.state === "WALKING";
  const isSitting = a.state === "SITTING_WORK" || a.state === "MEETING" || a.state === "LOUNGE_SIT";
  const bob = isWalking ? Math.abs(Math.sin(a.walkPhase)) * -4 : Math.sin(a.workPhase) * 1.4;

  ctx.save();
  ctx.translate(a.x, a.y);

  // Selection ground ring
  if (isSel) {
    ctx.strokeStyle = a.color;
    ctx.lineWidth = 2.5;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.ellipse(0, 12, 24, 11, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // Soft floor shadow
  ctx.fillStyle = "rgba(34,28,24,0.18)";
  ctx.beginPath();
  ctx.ellipse(0, 12, 14, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  // Body coordinates (sitting lowers torso slightly into chair)
  const seatDrop = isSitting ? 4 : 0;
  const headY = -30 + bob + seatDrop;
  const shoulderY = -16 + bob + seatDrop;
  const hipY = 1 + seatDrop;

  ctx.strokeStyle = "#1f1916";
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  // LEGS (animated walking stride vs bent seated pose!)
  ctx.lineWidth = 3.2;
  if (isWalking) {
    const stride = Math.sin(a.walkPhase) * 9;
    ctx.beginPath();
    ctx.moveTo(0, hipY);
    ctx.lineTo(stride, hipY + 12);
    ctx.moveTo(0, hipY);
    ctx.lineTo(-stride, hipY + 12);
    ctx.stroke();
  } else if (isSitting) {
    // Bent knees sitting forward in chair!
    ctx.beginPath();
    ctx.moveTo(0, hipY);
    ctx.lineTo(a.face * 9, hipY + 3);
    ctx.lineTo(a.face * 10, hipY + 11);
    ctx.moveTo(0, hipY);
    ctx.lineTo(a.face * 5, hipY + 5);
    ctx.lineTo(a.face * 6, hipY + 12);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(0, hipY); ctx.lineTo(-5, hipY + 12);
    ctx.moveTo(0, hipY); ctx.lineTo(5, hipY + 12);
    ctx.stroke();
  }

  // TORSO (with signature colored studio shirt/jacket!)
  ctx.fillStyle = a.color;
  drawRoundedRect(-7, shoulderY, 14, 18, 6);
  ctx.fill();
  ctx.strokeStyle = "#1f1916";
  ctx.lineWidth = 2;
  ctx.stroke();

  // ARMS (typing, sketching, sipping coffee, or swinging while walking!)
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  if (isWalking) {
    const swing = Math.sin(a.walkPhase) * 8;
    ctx.moveTo(-4, shoulderY + 3); ctx.lineTo(-4 - swing, shoulderY + 14);
    ctx.moveTo(4, shoulderY + 3);  ctx.lineTo(4 + swing, shoulderY + 14);
  } else if (a.state === "SITTING_WORK") {
    const type = Math.sin(tick * 0.35 + a.workPhase) * 3.5;
    ctx.moveTo(0, shoulderY + 3); ctx.lineTo(a.face * 13, shoulderY + 11 + type * 0.5);
    ctx.moveTo(0, shoulderY + 5); ctx.lineTo(a.face * 11, shoulderY + 14 - type * 0.5);
  } else if (a.state === "WHITEBOARD") {
    const drawWave = Math.sin(tick * 0.24) * 5;
    ctx.moveTo(0, shoulderY + 3); ctx.lineTo(a.face * 15, shoulderY - 4 + drawWave);
    ctx.moveTo(0, shoulderY + 4); ctx.lineTo(-a.face * 6, shoulderY + 13);
  } else if (a.state === "LOUNGE_SIT" || a.state === "COFFEE_BREW") {
    const sip = Math.sin(tick * 0.08) * 3;
    ctx.moveTo(0, shoulderY + 4); ctx.lineTo(a.face * 11, shoulderY + 3 + sip);
    ctx.moveTo(0, shoulderY + 5); ctx.lineTo(-a.face * 6, shoulderY + 13);
  } else {
    const gest = Math.sin(tick * 0.14 + a.workPhase) * 4;
    ctx.moveTo(0, shoulderY + 3); ctx.lineTo(a.face * 12, shoulderY + 6 + gest);
    ctx.moveTo(0, shoulderY + 4); ctx.lineTo(-a.face * 8, shoulderY + 12);
  }
  ctx.stroke();

  // Hand Prop (steaming mug, script, or tablet)
  if (a.state === "LOUNGE_SIT" || a.state === "COFFEE_BREW" || (isWalking && a.targetStation === "loungeSofa1")) {
    ctx.fillStyle = "#fffdf8";
    ctx.strokeStyle = "#3a2e25";
    ctx.lineWidth = 1.4;
    ctx.fillRect(a.face * 10 - 3, shoulderY + 1, 7, 8);
    ctx.strokeRect(a.face * 10 - 3, shoulderY + 1, 7, 8);
  } else if (a.state === "MEETING" && a.id === "nadia") {
    ctx.fillStyle = "#fffdf8";
    ctx.fillRect(a.face * 10 - 4, shoulderY + 3, 9, 10);
  }

  // HEAD (classic crisp white Sticky Story circle!)
  ctx.fillStyle = "#fffdf8";
  ctx.strokeStyle = "#1f1916";
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(0, headY, 12.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Expressive Eyes & Smile
  const ex = a.face * 3;
  ctx.fillStyle = "#1f1916";
  ctx.beginPath();
  ctx.arc(ex - 2.5, headY - 1.5, 1.8, 0, Math.PI * 2);
  ctx.arc(ex + 3.5, headY - 1.5, 1.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#1f1916";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(ex + 0.5, headY + 2, 3.2, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();

  // Distinct Character Accessories
  if (a.accessory === "scarf") {
    // Nadia's glasses + ponytail + terracotta scarf
    ctx.strokeStyle = "#c45530";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-7, shoulderY + 1); ctx.lineTo(7, shoulderY + 1);
    ctx.stroke();
    ctx.fillStyle = "#3b2c25";
    ctx.beginPath();
    ctx.arc(-a.face * 12, headY - 1, 5, 0, Math.PI * 2);
    ctx.fill();
  } else if (a.accessory === "beret") {
    // Raka's director beret
    ctx.fillStyle = "#263c52";
    ctx.beginPath();
    ctx.ellipse(-1, headY - 11, 13, 5, -0.15, 0, Math.PI * 2);
    ctx.fill();
  } else if (a.accessory === "headphones") {
    // Sora's studio over-ear headphones
    ctx.strokeStyle = "#5b3269";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, headY - 1, 14, Math.PI * 1.05, Math.PI * 1.95);
    ctx.stroke();
    ctx.fillStyle = "#7b4b8a";
    ctx.fillRect(-15, headY - 5, 4, 9);
    ctx.fillRect(11, headY - 5, 4, 9);
  } else if (a.accessory === "hoodie") {
    // Bima's cap brim
    ctx.fillStyle = "#2f7553";
    ctx.beginPath();
    ctx.arc(0, headY - 4, 12, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(a.face > 0 ? 4 : -15, headY - 6, 11, 3.5);
  } else if (a.accessory === "visor") {
    // Nova's amber AI halo/visor
    ctx.strokeStyle = "#c77d1a";
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(ex - 6, headY - 6); ctx.lineTo(ex + 7, headY - 6);
    ctx.stroke();
  }

  // Name badge beneath feet
  ctx.font = "700 11px 'Plus Jakarta Sans', sans-serif";
  const nw = ctx.measureText(a.name).width + 12;
  ctx.fillStyle = isSel ? a.color : "rgba(255,253,248,0.92)";
  drawRoundedRect(-nw / 2, 16, nw, 17, 6);
  ctx.fill();
  ctx.fillStyle = isSel ? "#fffdf8" : "#221c18";
  ctx.textAlign = "center";
  ctx.fillText(a.name, 0, 28);

  // Live Speech Bubble (shown for selected agent or active recent quote)
  if (a.bubble && (a.bubbleTimer > 0 || isSel)) {
    ctx.font = "600 11px 'Plus Jakarta Sans', sans-serif";
    const bw = Math.max(92, ctx.measureText(a.bubble).width + 18);
    const by = headY - 40;
    ctx.fillStyle = "#fffdf8";
    ctx.strokeStyle = isSel ? a.color : "#c8b69b";
    ctx.lineWidth = isSel ? 2 : 1.3;
    drawRoundedRect(-bw / 2, by, bw, 23, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#221c18";
    ctx.fillText(a.bubble, 0, by + 15);
  }

  ctx.textAlign = "left";
  ctx.restore();
}

function renderScene() {
  const pal = getPalette();
  drawFloorAndWalls(pal);
  drawOfficeFurniture(pal);

  // Draw floor click ripples
  RIPPLES.forEach((rp) => {
    ctx.strokeStyle = `rgba(196, 85, 48, ${rp.alpha})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(rp.x, rp.y, rp.r, rp.r * 0.55, 0, 0, Math.PI * 2);
    ctx.stroke();
  });

  drawStudioCat();

  // Depth-sort agents by Y position so foreground characters cleanly overlap background ones
  const sorted = [...AGENTS].sort((a, b) => a.y - b.y);
  sorted.forEach(drawStickAgent);

  // Subtle ambient wash for Golden Hour / Night Shift
  if (pal.ambient !== "rgba(0, 0, 0, 0)") {
    ctx.fillStyle = pal.ambient;
    ctx.fillRect(0, 0, WORLD_W, WORLD_H);
  }
}

function frameLoop() {
  if (!paused) {
    tick++;
    updateAgents();
  }
  renderScene();
  requestAnimationFrame(frameLoop);
}

// ============================================================
// INTERACTION & UI BINDINGS
// ============================================================
function getSelectedAgent() {
  return AGENTS.find((a) => a.id === selectedAgentId) || AGENTS[4];
}

function updateInspectorUI() {
  const a = getSelectedAgent();
  document.getElementById("inspName").textContent = a.name;
  document.getElementById("inspRole").textContent = a.role;
  document.getElementById("inspState").textContent = humanState(a.state).toUpperCase();
  document.getElementById("inspTask").textContent = a.taskDesc;
  document.getElementById("inspSprintLabel").textContent = a.sprintLabel;
  document.getElementById("inspPct").textContent = `${a.progress}%`;
  document.getElementById("inspFill").style.width = `${a.progress}%`;
  document.getElementById("inspFill").style.background = a.color;
}

function renderRoster() {
  const wrap = document.getElementById("rosterList");
  wrap.innerHTML = AGENTS.map((a) => `
    <button class="roster-item ${a.id === selectedAgentId ? "selected" : ""}" data-pick="${a.id}">
      <div class="roster-left">
        <span class="roster-swatch" style="background:${a.color}"></span>
        <div>
          <div class="roster-name">${a.name}</div>
          <div class="roster-sub">${a.role}</div>
        </div>
      </div>
      <span class="roster-state">${humanState(a.state)}</span>
    </button>
  `).join("");

  wrap.querySelectorAll("[data-pick]").forEach((btn) => {
    btn.addEventListener("click", () => {
      selectedAgentId = btn.dataset.pick;
      updateInspectorUI();
      renderRoster();
    });
  });
}

// Canvas click: select agent if clicked near one, else walk selected agent to clicked floor spot
canvas.addEventListener("click", (ev) => {
  const rect = canvas.getBoundingClientRect();
  const x = (ev.clientX - rect.left) * (WORLD_W / rect.width);
  const y = (ev.clientY - rect.top) * (WORLD_H / rect.height);

  let hit = null;
  let best = 38;
  AGENTS.forEach((a) => {
    const d = Math.hypot(x - a.x, y - (a.y - 12));
    if (d < best) {
      best = d;
      hit = a;
    }
  });

  if (hit) {
    selectedAgentId = hit.id;
    hit.bubbleTimer = 220;
    updateInspectorUI();
    renderRoster();
    logActivity(`Memantau ${hit.name} (${hit.role}) — ${humanState(hit.state)}.`);
  } else {
    sendAgentToPoint(getSelectedAgent(), x, y);
  }
});

// Direct Agent Commands
document.querySelectorAll(".cmd-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    const a = getSelectedAgent();
    const cmd = btn.dataset.cmd;
    if (cmd === "desk") sendAgentToStation(a, a.homeStation, "Siap kerja di meja!");
    if (cmd === "coffee") sendAgentToStation(a, "coffeeBar", "Saatnya ngopi ☕");
    if (cmd === "meeting") sendAgentToStation(a, a.huddleSeat, "Menuju ruang huddle!");
    if (cmd === "board") sendAgentToStation(a, "whiteboard", "Sketsa ide di papan!");
  });
});

// Top Studio Actions
document.getElementById("allHandsBtn").addEventListener("click", () => {
  AGENTS.forEach((a) => sendAgentToStation(a, a.huddleSeat, "All-hands Ep. 7!"));
  logActivity("Semua 6 agent berkumpul di Huddle Table untuk brainstorming Episode 7 (Eiffel Tower 1925)!");
});

document.getElementById("backToWorkBtn").addEventListener("click", () => {
  AGENTS.forEach((a) => sendAgentToStation(a, a.homeStation, "Kembali produksi!"));
  logActivity("Seluruh tim kembali duduk ke meja kerja masing-masing.");
});

document.getElementById("coffeeWaveBtn").addEventListener("click", () => {
  const coffeeCrew = ["nadia", "raka", "bima"];
  AGENTS.forEach((a, i) => {
    if (coffeeCrew.includes(a.id)) {
      sendAgentToStation(a, i === 0 ? "coffeeBar" : i === 1 ? "loungeSofa1" : "loungeSofa2", "Break kopi bareng ☕");
    }
  });
  logActivity("Nadia, Raka, dan Bima sedang istirahat di Coffee Bar & Lounge.");
});

document.getElementById("pauseOfficeBtn").addEventListener("click", (e) => {
  paused = !paused;
  e.target.textContent = paused ? "▶ Resume" : "⏸ Pause";
});

// Lighting Mood Switcher
document.querySelectorAll(".mood-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    studioMood = btn.dataset.mood;
    document.querySelectorAll(".mood-btn").forEach((b) => b.classList.toggle("active", b === btn));
  });
});

// Right Panel Tabs
document.querySelectorAll(".panel-tab").forEach((tab) => {
  tab.addEventListener("click", () => {
    const name = tab.dataset.panel;
    document.querySelectorAll(".panel-tab").forEach((t) => {
      const on = t === tab;
      t.classList.toggle("active", on);
      t.setAttribute("aria-selected", on ? "true" : "false");
    });
    document.querySelectorAll(".panel-section").forEach((s) => {
      s.classList.toggle("hidden", s.id !== `panel-${name}`);
    });
  });
});

// Video Filters
document.querySelectorAll(".filter-pill").forEach((pill) => {
  pill.addEventListener("click", () => {
    videoFilter = pill.dataset.vfilter;
    document.querySelectorAll(".filter-pill").forEach((p) => p.classList.toggle("active", p === pill));
    renderVideos();
  });
});

// Real-Time WIB Clock & 15:00 UTC Daily Cron Countdown
function updateClocks() {
  const now = new Date();
  const wibStr = new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false
  }).format(now);
  document.getElementById("wibClock").textContent = `${wibStr} WIB`;

  // Next 15:00 UTC
  const next = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 15, 0, 0));
  if (next <= now) next.setUTCDate(next.getUTCDate() + 1);
  const diffSec = Math.floor((next - now) / 1000);
  const hh = String(Math.floor(diffSec / 3600)).padStart(2, "0");
  const mm = String(Math.floor((diffSec % 3600) / 60)).padStart(2, "0");
  document.getElementById("cronCountdown").textContent = `Next Cron ${hh}h ${mm}m`;
}

// Load Live Channel Status from status.json
function renderVideos() {
  if (!studioData) return;
  const list = studioData.videos.filter((v) => videoFilter === "all" || v.format === videoFilter);
  document.getElementById("videoList").innerHTML = list.map((v) => `
    <article class="video-card ${v.privacy === "private" ? "is-private" : ""}">
      <div class="video-head">
        <a class="video-title" href="https://youtu.be/${v.id}" target="_blank" rel="noopener">${v.title}</a>
        <span class="video-views">${v.views} views</span>
      </div>
      <div class="video-meta">
        <span class="tag">${v.episode}</span>
        <span class="tag">${v.format === "short" ? "9:16 Short" : "16:9 Full"}</span>
        <span class="tag ${v.privacy === "private" ? "priv" : ""}">${v.privacy.toUpperCase()}</span>
        <span>👍 ${v.likes}</span>
      </div>
      <div class="video-action">${v.action}</div>
    </article>
  `).join("");
}

function renderViralBank() {
  const el = document.getElementById("viralList");
  if (!el || !studioData || !studioData.viral_stories) return;
  el.innerHTML = studioData.viral_stories.map((s) => `
    <article class="video-card ${s.status === "PRODUCING NOW" ? "is-private" : ""}">
      <div class="video-head">
        <span class="video-title">${s.slot} · ${s.title}</span>
        <span class="video-views">CTR ${s.ctr}</span>
      </div>
      <div class="video-meta">
        <span class="tag">${s.pillar}</span>
        <span class="tag">RPM ${s.rpm}</span>
        <span class="tag ${s.status === "PRODUCING NOW" ? "priv" : ""}">${s.status}</span>
      </div>
    </article>
  `).join("");
}

function renderQueue() {
  if (!studioData) return;
  document.getElementById("queueList").innerHTML = studioData.queue.map((q) => {
    const cls = q.status === "uploaded" ? "uploaded" : q.status === "ready_to_publish" ? "ready" : "next";
    const lbl = q.status === "uploaded" ? "UPLOADED ✓" : q.status === "ready_to_publish" ? "PUBLISH NOW" : "PRODUCING";
    return `
      <div class="queue-item">
        <div class="queue-top">
          <span class="queue-ep">${q.ep} · ${q.title}</span>
          <span class="q-pill ${cls}">${lbl}</span>
        </div>
        <div class="queue-detail">${q.detail}</div>
      </div>
    `;
  }).join("");
}

async function loadStudioStatus() {
  try {
    const res = await fetch(`status.json?t=${Date.now()}`);
    studioData = await res.json();
    const ch = studioData.channel;
    document.getElementById("headerChannel").textContent = `Autopilot ${ch.autopilot_status} · ${ch.handle}`;
    document.getElementById("headerSync").textContent = `Synced ${studioData.updated_at_utc.slice(0, 16).replace("T", " ")} UTC`;
    document.getElementById("metricSubs").textContent = ch.subscribers;
    document.getElementById("metricViews").textContent = ch.total_views;

    const topVid = [...studioData.videos].sort((a, b) => b.views - a.views)[0];
    if (topVid) document.getElementById("metricTop").textContent = topVid.views;

    const subPct = Math.min(100, (ch.subscribers / ch.ypp_sub_goal) * 100);
    const whPct = Math.min(100, (ch.watch_hours_28d / ch.ypp_watch_goal) * 100);
    document.getElementById("yppSubText").textContent = `${ch.subscribers} / ${ch.ypp_sub_goal.toLocaleString()} (${subPct.toFixed(1)}%)`;
    document.getElementById("yppSubBar").style.width = `${Math.max(2, subPct)}%`;
    document.getElementById("yppWhText").textContent = `${ch.watch_hours_28d.toFixed(1)} / ${ch.ypp_watch_goal.toLocaleString()} hrs`;
    document.getElementById("yppWhBar").style.width = `${Math.max(1, whPct)}%`;

    const privVid = studioData.videos.find((v) => v.privacy === "private");
    if (!privVid) {
      document.getElementById("privateAlert").style.display = "none";
    } else {
      document.getElementById("privateAlertLink").href = `https://youtu.be/${privVid.id}`;
    }

    renderViralBank();
    renderVideos();
    renderQueue();
  } catch (err) {
    console.warn("Could not load status.json:", err);
  }
}

// Start Living Studio!
updateInspectorUI();
renderRoster();
updateClocks();
setInterval(updateClocks, 1000);
loadStudioStatus();
frameLoop();
