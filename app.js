"use strict";
/* ---------- globals from CDN scripts ---------- */
const { useState, useEffect, useRef, useCallback } = React;
/* Icons and the chart are defined as plain inline SVG components further down
   this file (see icons.jsx / chart.jsx sources) — no lucide-react or recharts
   dependency needed. */
/* ---------- localStorage-backed shim for the window.storage API ---------- */
/* The original component was built for an environment that provides
   window.storage.get/set (Claude.ai artifacts). This shim gives it the
   same shape using plain localStorage, so the rest of the app needs no changes. */
if (!window.storage) {
    window.storage = {
        async get(key) {
            try {
                const raw = localStorage.getItem("qr:" + key);
                if (raw === null)
                    return null;
                return { key, value: raw, shared: false };
            }
            catch (_a) {
                return null;
            }
        },
        async set(key, value) {
            try {
                localStorage.setItem("qr:" + key, value);
                return { key, value, shared: false };
            }
            catch (_a) {
                return null;
            }
        },
        async delete(key) {
            try {
                localStorage.removeItem("qr:" + key);
                return { key, deleted: true, shared: false };
            }
            catch (_a) {
                return null;
            }
        },
        async list(prefix) {
            try {
                const keys = Object.keys(localStorage)
                    .filter((k) => k.startsWith("qr:" + (prefix || "")))
                    .map((k) => k.slice(3));
                return { keys };
            }
            catch (_a) {
                return null;
            }
        },
    };
}
/* ---------- minimal inline icon set (lucide-style, stroke-based) ---------- */
/* Replaces the lucide-react import so the app has zero risk of a CDN/UMD
   global mismatch. Same visual language: 24x24 viewbox, round caps/joins,
   currentColor stroke, no fill. */
function Icon({ size = 24, children }) {
    return (React.createElement("svg", { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round" }, children));
}
function ChevronLeft({ size }) {
    return (React.createElement(Icon, { size: size },
        React.createElement("polyline", { points: "15 18 9 12 15 6" })));
}
function Mic({ size }) {
    return (React.createElement(Icon, { size: size },
        React.createElement("path", { d: "M12 2a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" }),
        React.createElement("path", { d: "M19 10v1a7 7 0 0 1-14 0v-1" }),
        React.createElement("line", { x1: "12", y1: "18", x2: "12", y2: "22" }),
        React.createElement("line", { x1: "8", y1: "22", x2: "16", y2: "22" })));
}
function MicOff({ size }) {
    return (React.createElement(Icon, { size: size },
        React.createElement("line", { x1: "2", y1: "2", x2: "22", y2: "22" }),
        React.createElement("path", { d: "M9 5a3 3 0 0 1 6 0v6a3 3 0 0 1-.18 1.03" }),
        React.createElement("path", { d: "M5 10v1a7 7 0 0 0 11.6 5.26" }),
        React.createElement("path", { d: "M19 10v1a7 7 0 0 1-.3 2.06" }),
        React.createElement("line", { x1: "12", y1: "18", x2: "12", y2: "22" }),
        React.createElement("line", { x1: "8", y1: "22", x2: "16", y2: "22" })));
}
function Copy({ size }) {
    return (React.createElement(Icon, { size: size },
        React.createElement("rect", { x: "9", y: "9", width: "13", height: "13", rx: "2" }),
        React.createElement("path", { d: "M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" })));
}
function Check({ size }) {
    return (React.createElement(Icon, { size: size },
        React.createElement("polyline", { points: "20 6 9 17 4 12" })));
}
function BookOpen({ size }) {
    return (React.createElement(Icon, { size: size },
        React.createElement("path", { d: "M2 4.5A2.5 2.5 0 0 1 4.5 2H9a2 2 0 0 1 2 2v15a1.5 1.5 0 0 0-1.5-1.5H2Z" }),
        React.createElement("path", { d: "M22 4.5A2.5 2.5 0 0 0 19.5 2H15a2 2 0 0 0-2 2v15a1.5 1.5 0 0 1 1.5-1.5H22Z" })));
}
function SettingsIcon({ size }) {
    return (React.createElement(Icon, { size: size },
        React.createElement("circle", { cx: "12", cy: "12", r: "3" }),
        React.createElement("path", { d: "M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.6 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.6a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z" })));
}
function Heart({ size }) {
    return (React.createElement(Icon, { size: size },
        React.createElement("path", { d: "M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" })));
}
function ArrowRight({ size }) {
    return (React.createElement(Icon, { size: size },
        React.createElement("line", { x1: "5", y1: "12", x2: "19", y2: "12" }),
        React.createElement("polyline", { points: "12 5 19 12 12 19" })));
}
function Phone({ size }) {
    return (React.createElement(Icon, { size: size },
        React.createElement("path", { d: "M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.362 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.338 1.85.573 2.81.7A2 2 0 0 1 22 16.92Z" })));
}
function MessageCircle({ size }) {
    return (React.createElement(Icon, { size: size },
        React.createElement("path", { d: "M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5Z" })));
}
/* ---------- minimal stress-trend line chart (replaces Recharts) ---------- */
/* Draws the same thing the original chart showed: stress (0-10) over check-ins,
   with a y-axis, light grid, and tap-to-reveal tooltip per point. */
function StressTrendChart({ data, color, gridColor, textColor, fontMono, fontBody }) {
    const [active, setActive] = useState(null);
    const width = 320;
    const height = 120;
    const padL = 24;
    const padR = 10;
    const padT = 10;
    const padB = 14;
    const innerW = width - padL - padR;
    const innerH = height - padT - padB;
    const n = data.length;
    const xFor = (i) => padL + (n <= 1 ? innerW / 2 : (innerW * i) / (n - 1));
    const yFor = (v) => padT + innerH - (innerH * v) / 10;
    const points = data.map((d, i) => (Object.assign({ x: xFor(i), y: yFor(d.stress) }, d)));
    const path = points.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(" ");
    const gridYs = [0, 2.5, 5, 7.5, 10];
    return (React.createElement("div", { style: { position: "relative", width: "100%", height: "100%" } },
        React.createElement("svg", { viewBox: `0 0 ${width} ${height}`, width: "100%", height: "100%", preserveAspectRatio: "none" },
            gridYs.map((v) => (React.createElement("line", { key: v, x1: padL, x2: width - padR, y1: yFor(v), y2: yFor(v), stroke: gridColor, strokeWidth: 1 }))),
            gridYs.map((v) => (React.createElement("text", { key: "t" + v, x: 2, y: yFor(v) + 3, fontSize: 9, fontFamily: fontMono, fill: textColor }, v))),
            React.createElement("path", { d: path, fill: "none", stroke: color, strokeWidth: 2.5, strokeLinecap: "round", strokeLinejoin: "round" }),
            points.map((p, i) => (React.createElement("circle", { key: i, cx: p.x, cy: p.y, r: active === i ? 5 : 3, fill: color, stroke: "#fff", strokeWidth: 1, style: { cursor: "pointer" }, onClick: () => setActive(active === i ? null : i) })))),
        active !== null && points[active] && (React.createElement("div", { style: {
                position: "absolute",
                left: 0,
                right: 0,
                bottom: 0,
                textAlign: "center",
                fontFamily: fontBody,
                fontSize: 12,
                color: textColor,
                background: "rgba(255,255,255,0.85)",
                borderRadius: 8,
                padding: "3px 8px",
                pointerEvents: "none",
            } },
            points[active].label,
            ": ",
            points[active].stress,
            "/10"))));
}
/* ----------------------------- design tokens ----------------------------- */
const COLOR = {
    mist: "#E8F5F2", // background — soft seafoam
    mistDeep: "#D4EDE8",
    ink: "#1D3330", // primary text — deep teal-green
    inkSoft: "#4A6B65",
    moss: "#3D9E8C", // primary accent — seafoam green
    mossDeep: "#2E7A6B",
    rose: "#6BB8A8", // secondary accent — lighter seafoam
    roseDeep: "#4A9B8A",
    card: "#F4FCFA", // card background — almost white with green tint
    line: "#C2DED9", // borders — soft seafoam
    dusk: "#1A3330", // emergency bg — deep seafoam
    duskDeep: "#112522",
    dawn: "#7DCABB", // emergency accent
    dawnSoft: "#B2DDD6",
    duskInk: "#E0F2EE",
};
// soft seafoam gradient used across the app
const GRADIENT = `linear-gradient(160deg, #D4EDE8 0%, #C8E8E0 42%, #D8EEE8 100%)`;
const FONT_DISPLAY = "'Fraunces', Georgia, serif";
const FONT_BODY = "'Inter', -apple-system, system-ui, sans-serif";
const FONT_MONO = "'IBM Plex Mono', monospace";
/* ----------------------------- content data ----------------------------- */
const EMOTIONS = [
    { key: "overwhelmed", emoji: "😰", label: "Overwhelmed" },
    { key: "platefull", emoji: "🍽️", label: "My plate feels full" },
    { key: "racingbrain", emoji: "🤯", label: "My brain won't stop" },
    { key: "foggy", emoji: "🌫️", label: "Brain feels foggy" },
    { key: "guilty", emoji: "😔", label: "Afraid I'll disappoint someone" },
    { key: "anxious", emoji: "😨", label: "Anxious" },
    { key: "burnedout", emoji: "😩", label: "Burned out" },
    { key: "needquiet", emoji: "🤍", label: "I need quiet" },
    { key: "unsure", emoji: "😕", label: "I don't have words" },
    { key: "missing", emoji: "❤️", label: "I miss someone" },
    { key: "hurt", emoji: "💔", label: "Hurt" },
    { key: "sad", emoji: "😞", label: "Sad" },
    { key: "numb", emoji: "😶", label: "Numb" },
    { key: "good", emoji: "😊", label: "Good, actually" },
];
const EMOTION_BY_KEY = Object.fromEntries(EMOTIONS.map((e) => [e.key, e]));
const BODY_OPTIONS = [
    { text: "Chest tight", map: ["anxious", "overwhelmed"] },
    { text: "Knot in stomach", map: ["guilty", "anxious"] },
    { text: "Heavy shoulders", map: ["burnedout", "platefull"] },
    { text: "Head pressure", map: ["racingbrain", "foggy"] },
    { text: "Racing heart", map: ["anxious"] },
    { text: "Exhausted", map: ["burnedout"] },
    { text: "Can't sit still", map: ["anxious", "overwhelmed"] },
    { text: "Can't think", map: ["foggy", "racingbrain"] },
    { text: "Crying", map: ["sad", "hurt"] },
    { text: "Nothing", map: ["numb"] },
];
const THOUGHT_OPTIONS = [
    { text: "I'm disappointing people.", map: ["guilty", "anxious"] },
    { text: "My plate feels full.", map: ["platefull", "overwhelmed"] },
    { text: "I don't have enough time.", map: ["overwhelmed", "platefull"] },
    { text: "I'm afraid I'll make things worse.", map: ["anxious", "guilty"] },
    { text: "I don't know what I need.", map: ["unsure", "foggy"] },
    { text: "I want someone with me.", map: ["missing", "sad"] },
    { text: "I want to disappear for today.", map: ["burnedout", "overwhelmed"] },
    { text: "I just need quiet.", map: ["needquiet", "burnedout"] },
    { text: "I'm scared people are upset with me.", map: ["anxious", "guilty"] },
    { text: "I can't organize my brain.", map: ["foggy", "racingbrain"] },
];
const CRISIS_PROMPTS = ["Hopeless", "Panic", "Can't stop crying", "Everything is too much"];
const NEED_OPTIONS = [
    "I need rest.",
    "I need reassurance.",
    "I need food.",
    "I need sleep.",
    "I need less pressure.",
    "I need help prioritizing.",
    "I need a hug.",
    "I need quiet.",
    "I need to vent.",
    "I need to cry.",
];
const COPING = {
    overwhelmed: ["Drink some water.", "Eat something, even something small.", "Pick one task — just one.", "Take five slow breaths.", "Step out of the room for two minutes.", "Write down one sentence about what's going on."],
    anxious: ["Name five things you can see right now.", "Remind yourself: this feeling will pass.", "Ask — is this happening now, or in my head?", "Make your exhale longer than your inhale.", "Put both feet flat on the floor."],
    guilty: ["Ask: did someone actually tell me they're hurt?", "Ask: am I assuming?", "Ask: what evidence do I actually have?", "Separate what you did from who you are.", "Consider asking the person directly instead of guessing."],
    sad: ["Let yourself feel it for a few minutes without fighting it.", "Wrap yourself in something warm.", "Reach out to one person, even with a short message.", "Put on something familiar — low effort is fine.", "Drink some water."],
    platefull: ["Write down everything on your plate, then circle just one.", "Ask: does any of this actually have to happen today?", "It's okay to tell someone your plate is full. That's honesty, not failure.", "Lower the bar for today. Small counts.", "Drink some water and take five slow breaths."],
    foggy: ["No need to think clearly right now — fog passes.", "Pick the smallest possible next step.", "Drink some water; foggy often means tired or hungry.", "Step away from screens for a few minutes.", "Say one thing out loud to get unstuck."],
    needquiet: ["You're allowed to need quiet. It's not pushing anyone away.", "Step somewhere calm for a few minutes, even the bathroom.", "Put your phone face-down for a bit.", "Lower the lights or close your eyes.", "Let people know you're going quiet for a while — it's not the same as disappearing."],
    numb: ["Touch something with texture — a blanket, your sleeve, anything.", "Splash some cool water on your face.", "Name three things you can hear right now.", "No pressure to feel anything specific right now.", "Drink some water."],
    missing: ["Send a short message, even just \"thinking of you.\"", "Look at something that feels comforting.", "Name what specifically you miss.", "Let yourself feel it — it's not a problem to fix."],
    burnedout: ["Lower the bar for today. Small counts.", "Rest before you feel \"allowed\" to.", "Cancel or postpone one thing, if you can.", "Eat something and drink some water.", "Try to sleep earlier tonight."],
    racingbrain: ["Write down everything in your head, unsorted, just to get it out.", "Pick the single next thing. Ignore the rest for now.", "Set a timer for ten minutes on one task only.", "Slow your breathing on purpose.", "Step away from screens for a few minutes."],
    hurt: ["Name what happened, in one sentence, without judging it.", "You're allowed to feel hurt without justifying it.", "Reach out to someone safe if you want company.", "Replaying it can wait. It doesn't need solving right now."],
    unsure: ["That's okay — you don't need to know right now.", "Try naming just one thing: body, thought, or need.", "Drink some water and check in again shortly.", "\"I don't know\" is allowed to be the honest answer."],
    good: ["Good — nothing here needs fixing.", "Maybe note what's working today, for later.", "Enjoy it without overanalyzing it."],
};
const OPENERS = {
    overwhelmed: "really overwhelmed",
    platefull: "like my plate is full",
    sad: "pretty sad",
    anxious: "anxious",
    foggy: "foggy and slow in my head",
    needquiet: "like I just need some quiet",
    numb: "kind of numb",
    missing: "like I'm missing you",
    guilty: "guilty, even if I can't fully explain why",
    burnedout: "burned out",
    racingbrain: "like my brain won't stop",
    hurt: "hurt",
    unsure: "off, but I can't quite name it",
    good: "good, actually",
};
const RELATIONSHIP_PHRASES = [
    "I love you.",
    "My plate feels full right now.",
    "I'm not pulling away.",
    "Nothing has changed.",
    "I need a little time.",
    "Please don't worry.",
    "Can you check on me later?",
    "I don't have words right now.",
    "I miss you.",
    "I need reassurance.",
    "I'm exhausted.",
    "I'm scared of making you feel guilty by saying this.",
];
const SLEEP_BANDS = ["< 4 hrs", "4–6 hrs", "6–8 hrs", "8+ hrs"];
const ATE_OPTIONS = ["Yes", "A little", "No"];
/* Anchoring truths — fixed points to return to when the thoughts drift */
const ANCHORS = [
    "Anxiety tells stories. Track records tell the truth.",
    "The storm doesn't erase the anchor beneath the waves.",
    "What has been proven doesn't stop being true because fear is loud.",
    "You have made it through every hard day so far.",
    "Feeling overwhelmed is not the same as things falling apart.",
    "One hard moment doesn't undo everything that has been built.",
];
/* My own words — things I've already said out loud. Starts empty; user adds their own. */
const DEFAULT_MY_AFFIRMATIONS = [];
/* Steadying images — gentle metaphors to hold onto */
const ANALOGIES = [
    { title: "The Ocean", line: "Even when life is moving fast, the distance between the people who love each other isn't as wide as it feels." },
    { title: "The River", line: "You don't have to carry everyone across. The river is fast, but not too wide — and you don't have to cross it alone." },
    { title: "The Brightest Star", line: "Even on cloudy nights, the stars are still there. What's real doesn't disappear because it's hard to see right now." },
    { title: "The Lighthouse", line: "You don't have to know where you're going right now. Just keep looking for the light." },
    { title: "The Anchor", line: "When thoughts drift toward fear, come back to what has consistently been true. The anchor holds even when the waves are high." },
    { title: "Moonlight", line: "You don't have to shine like the sun to be seen. Quiet light still reaches the people who love you." },
    { title: "The Rosebush", line: "Life is like a rose bush — beautiful, but with thorns ready to sting. Even the most beautiful rose bush goes through the hard seasons. You don't have to be the bloom right now." },
];
/* Themed reflections — gentle truths to read slowly, grouped by theme */
const REFLECTIONS = [
    {
        icon: "⚓",
        title: "The Anchor",
        lines: [
            "When your thoughts drift into fear, come back to what has already been proven.",
            "Anxiety tells stories. Track records tell the truth.",
            "The storm doesn't erase the anchor beneath the waves.",
        ],
    },
    {
        icon: "🌱",
        title: "Growth",
        lines: [
            "Healing isn't measured by never struggling again. It's measured by how gently you learn to treat yourself during the struggle.",
            "Rest is part of growing.",
            "You don't have to earn kindness by being productive.",
            "Even seeds spend time unseen before they bloom.",
        ],
    },
    {
        icon: "🌧️",
        title: "Hard Days",
        lines: [
            "Your hardest days do not define your heart.",
            "Being overwhelmed doesn't mean you're failing.",
            "You don't have to have all the words today.",
            "Today only asks for today.",
            "If all you can manage is breathing, then breathing is enough.",
        ],
    },
    {
        icon: "❤️",
        title: "Love",
        lines: [
            "You don't have to become easier to love.",
            "I never expected perfection. I only wanted you.",
            "You are loved on your loud days, your quiet days, and every day in between.",
            "Love isn't measured by how much you can give. Sometimes it's measured by allowing yourself to receive.",
        ],
    },
    {
        icon: "🌌",
        title: "Hope",
        lines: [
            "Every night eventually gives way to morning.",
            "Storms pass. Roots remain.",
            "You are never as alone as anxiety tells you.",
            "One small step is still forward.",
            "There is hope waiting on the other side of today.",
        ],
    },
];
/* Words from your person — user fills these in. Default structure provided as prompts. */
const DEFAULT_SHARED_QUOTES = [
    {
        icon: "✨",
        title: "What we mean to each other",
        lines: [],
    },
    {
        icon: "🤍",
        title: "Safe & loved",
        lines: [],
    },
    {
        icon: "🌧️",
        title: "When I'm overwhelmed",
        lines: [],
    },
    {
        icon: "🕊️",
        title: "Reassurance",
        lines: [],
    },
    {
        icon: "🌱",
        title: "Encouragement",
        lines: [],
    },
];
/* Brain Translator — reframes a harsh self-statement into something kinder & truer */
const BRAIN_TRANSLATIONS = [
    { thought: "I'm disappointing people.", reframe: "It sounds like you're overwhelmed, not failing. Feeling behind on what you owe people is not the same as letting them down." },
    { thought: "I'm falling behind.", reframe: "It sounds like there's too much on your plate right now — not that you're not enough. Behind compared to what? Today only asks for today." },
    { thought: "I can't organize my thoughts.", reframe: "Your brain is overloaded, not broken. When everything is loud at once, nothing sorts cleanly. That's the load, not you." },
    { thought: "I don't want to burden anyone.", reframe: "What you're calling a burden, the people who love you call trust. Letting someone in isn't taking from them." },
    { thought: "Everything feels loud.", reframe: "Your nervous system is turned all the way up right now. That's overwhelm talking — it will come back down." },
    { thought: "I'm pushing people away.", reframe: "Needing quiet isn't pushing away. You can go quiet and still be holding on — those aren't opposites." },
    { thought: "I should be handling this better.", reframe: "There's no 'better' way to carry something this heavy. You're handling it by still being here, still trying." },
    { thought: "I don't know.", reframe: "That's a real and honest answer. You don't have to name it to be allowed to feel it. 'I don't know' is enough for now." },
];
/* What your person would say — grouped by what you're feeling */
const LAURA_VOICE = [
    {
        key: "overwhelmed", icon: "😰", title: "If you're overwhelmed…",
        lines: [
            "You don't have to carry everything today.",
            "I don't need perfect. I just want you.",
            "Your worth has never depended on how much you accomplish.",
            "If your brain is loud, let me be your quiet.",
            "One thing at a time, sweetheart.",
            "Rest isn't quitting.",
            "I'm proud of you for making it this far today.",
            "Take the pressure off your shoulders for a minute. I'll help carry it.",
            "Even if all you can do today is breathe, I'm still proud of you.",
            "You don't have to prove your love to me by exhausting yourself.",
        ],
    },
    {
        key: "guilty", icon: "😔", title: "If you're feeling guilty…",
        lines: [
            "You're allowed to have limits.",
            "Needing rest doesn't make you selfish.",
            "You don't have to apologize for being human.",
            "Your heart is good. One hard day doesn't change that.",
            "I don't measure your love by your availability.",
            "You don't owe me perfection.",
            "You have permission to put yourself first sometimes.",
        ],
    },
    {
        key: "anxious", icon: "😟", title: "If you're anxious…",
        lines: [
            "Your mind is trying to protect you.",
            "Not every scary thought is true.",
            "Come back to what we've already proven.",
            "Remember your anchor.",
            "We've made it through hard days before.",
            "You don't have to solve tomorrow tonight.",
            "Breathe with me.",
            "You're safe.",
        ],
    },
    {
        key: "nowords", icon: "🥺", title: "If you don't have words…",
        lines: [
            "That's okay.",
            "You don't have to explain everything immediately.",
            "I'll still understand that you're trying.",
            "Silence doesn't scare me.",
            "One sentence is enough.",
            "One word is enough.",
            "Even \"I don't know\" is enough.",
        ],
    },
    {
        key: "disappointing", icon: "💙", title: "If you're afraid you're disappointing me…",
        lines: [
            "You aren't.",
            "Not today.",
            "Not yesterday.",
            "Not because you're overwhelmed.",
            "Nothing could make me stop choosing you.",
            "I care about you more than perfect conversations.",
            "I would rather know you're struggling than pretend you're okay.",
        ],
    },
    {
        key: "exhausted", icon: "😴", title: "If you're exhausted…",
        lines: [
            "Please rest.",
            "The world can wait.",
            "I'm not going anywhere.",
            "Your body deserves kindness too.",
            "Sleep isn't wasted time.",
            "Healing often looks like doing less.",
        ],
    },
    {
        key: "sad", icon: "😞", title: "If you're sad…",
        lines: [
            "You don't have to hide it from me.",
            "I'll sit beside you in the sadness.",
            "You don't have to become happy before you're worthy of love.",
            "You never have to earn comfort.",
        ],
    },
    {
        key: "numb", icon: "🤍", title: "If you're feeling numb…",
        lines: [
            "You don't have to force yourself to feel something.",
            "Numbness is still a feeling.",
            "We'll wait together until the colors come back.",
            "There is no deadline for healing.",
        ],
    },
    {
        key: "missing", icon: "❤️", title: "If you're missing me…",
        lines: [
            "I'm with you in every sunrise.",
            "In every moon.",
            "In every star.",
            "In every flower that reminds you of us.",
            "Distance never changes where my heart is.",
        ],
    },
    {
        key: "bed", icon: "🌙", title: "Before bed…",
        lines: [
            "You made it through another day.",
            "I'm proud of you.",
            "Thank you for staying.",
            "Sleep peacefully.",
            "Tomorrow is a fresh page.",
            "I love you always and forever.",
        ],
    },
];
/* Pressure-lifting content */
const YOU_DONT_HAVE_TO = [
    "have the right words.",
    "answer immediately.",
    "fix everything today.",
    "protect everyone else first.",
    "earn my patience.",
    "apologize for being overwhelmed.",
    "carry this alone.",
];
const ALREADY_ENOUGH = [
    "on productive days.",
    "on exhausted days.",
    "on quiet days.",
    "when you're overwhelmed.",
    "before you've finished everything.",
];
const ONE_SMALL_THINGS = [
    "Drink a glass of water.",
    "Stand outside for one minute.",
    "Stretch your shoulders.",
    "Eat something small.",
    "Put your phone down for five minutes.",
    "Tell someone you trust, \"I'm overwhelmed.\"",
    "Splash some cool water on your face.",
    "Take five slow breaths.",
    "Sit down and do nothing for two minutes.",
];
const SET_IT_DOWN = ["Work", "Family", "Relationship", "Tomorrow", "Things I can't control"];
const IS_THIS_TRUE_Q = [
    "Did someone actually tell you that?",
    "Are you assuming?",
    "What evidence do you actually have?",
    "What would your person probably say?",
];
const FLOW = ["home", "body", "thoughts", "summary", "needs", "coping", "relationship", "message"];
/* Default "things that are true right now" — editable from the screen */
const DEFAULT_STABLE_FACTS = [
    "Someone who loves me knows what's going on.",
    "I have made it through every hard day so far.",
    "I am safe right now.",
    "The people who love me are not going anywhere.",
    "This feeling will pass.",
    "I don't have to have it all figured out today.",
];
/* ----------------------------- small utils ----------------------------- */
function scoreEmotions({ primaryKey, bodySel, thoughtSel }) {
    const scores = Object.fromEntries(EMOTIONS.map((e) => [e.key, 0]));
    if (primaryKey && scores[primaryKey] !== undefined)
        scores[primaryKey] += 3;
    bodySel.forEach((i) => { var _a; return (_a = BODY_OPTIONS[i]) === null || _a === void 0 ? void 0 : _a.map.forEach((k) => (scores[k] += 1)); });
    thoughtSel.forEach((i) => { var _a; return (_a = THOUGHT_OPTIONS[i]) === null || _a === void 0 ? void 0 : _a.map.forEach((k) => (scores[k] += 1)); });
    return scores;
}
function topKeys(scores, n = 2) {
    return Object.entries(scores)
        .filter(([, v]) => v > 0)
        .sort((a, b) => b[1] - a[1])
        .slice(0, n)
        .map(([k]) => k);
}
function buildMessage(emotionKey, phrases) {
    const parts = [];
    if (emotionKey && OPENERS[emotionKey])
        parts.push(`I'm feeling ${OPENERS[emotionKey]} right now.`);
    phrases.forEach((p) => parts.push(p));
    if (parts.length === 0)
        return "";
    return parts.join(" ");
}
function todayLabel() {
    return new Date().toLocaleDateString(undefined, { weekday: "long", month: "short", day: "numeric" });
}
function sleepHoursFromBand(band) {
    if (band === "< 4 hrs")
        return 3;
    if (band === "4–6 hrs")
        return 5;
    if (band === "6–8 hrs")
        return 7;
    if (band === "8+ hrs")
        return 8.5;
    return null;
}
/* ----------------------------- storage helpers ----------------------------- */
const JOURNAL_KEY = "groundfloor-journal-entries";
const SETTINGS_KEY = "groundfloor-settings";
const STABLE_FACTS_KEY = "groundfloor-stable-facts";
const NOTICES_KEY = "groundfloor-notices";
const AFFIRMATIONS_KEY = "groundfloor-affirmations";
const SHARED_QUOTES_KEY = "groundfloor-shared-quotes";
const LAURA_VOICE_KEY = "groundfloor-laura-voice";
async function loadJournal() {
    try {
        const res = await window.storage.get(JOURNAL_KEY, false);
        return res ? JSON.parse(res.value) : [];
    }
    catch (_a) {
        return [];
    }
}
async function saveJournal(entries) {
    try {
        await window.storage.set(JOURNAL_KEY, JSON.stringify(entries), false);
    }
    catch (_a) {
        /* ignore — keep working in-memory */
    }
}
async function loadSettings() {
    try {
        const res = await window.storage.get(SETTINGS_KEY, false);
        return res ? JSON.parse(res.value) : {};
    }
    catch (_a) {
        return {};
    }
}
async function saveSettings(settings) {
    try {
        await window.storage.set(SETTINGS_KEY, JSON.stringify(settings), false);
    }
    catch (_a) {
        /* ignore */
    }
}
async function loadStableFacts() {
    try {
        const res = await window.storage.get(STABLE_FACTS_KEY, false);
        return res ? JSON.parse(res.value) : DEFAULT_STABLE_FACTS;
    }
    catch (_a) {
        return DEFAULT_STABLE_FACTS;
    }
}
async function saveStableFacts(facts) {
    try {
        await window.storage.set(STABLE_FACTS_KEY, JSON.stringify(facts), false);
    }
    catch ( /* ignore */_a) { /* ignore */ }
}
async function loadNotices() {
    try {
        const res = await window.storage.get(NOTICES_KEY, false);
        return res ? JSON.parse(res.value) : [];
    }
    catch (_a) {
        return [];
    }
}
async function saveNotices(notices) {
    try {
        await window.storage.set(NOTICES_KEY, JSON.stringify(notices), false);
    }
    catch ( /* ignore */_a) { /* ignore */ }
}
async function loadAffirmations() {
    try {
        const res = await window.storage.get(AFFIRMATIONS_KEY, false);
        return res ? JSON.parse(res.value) : DEFAULT_MY_AFFIRMATIONS;
    }
    catch (_a) {
        return DEFAULT_MY_AFFIRMATIONS;
    }
}
async function saveAffirmations(items) {
    try {
        await window.storage.set(AFFIRMATIONS_KEY, JSON.stringify(items), false);
    }
    catch ( /* ignore */_a) { /* ignore */ }
}
async function loadSharedQuotes() {
    try {
        const res = await window.storage.get(SHARED_QUOTES_KEY, false);
        return res ? JSON.parse(res.value) : DEFAULT_SHARED_QUOTES;
    }
    catch (_a) {
        return DEFAULT_SHARED_QUOTES;
    }
}
async function saveSharedQuotes(quotes) {
    try {
        await window.storage.set(SHARED_QUOTES_KEY, JSON.stringify(quotes), false);
    }
    catch ( /* ignore */_a) { /* ignore */ }
}
/* ----------------------------- crisis resources by country ----------------------------- */
const CRISIS_RESOURCES = {
    AU: [
        { icon: "phone", text: "000 — Police, fire, ambulance (life-threatening emergency)" },
        { icon: "phone", text: "13 11 14 — Lifeline Australia, 24/7 crisis support" },
        { icon: "message", text: "0477 13 11 14 — Lifeline text line (24/7)" },
    ],
    US: [
        { icon: "phone", text: "911 — Police, fire, ambulance (life-threatening emergency)" },
        { icon: "phone", text: "988 — Suicide & Crisis Lifeline, 24/7 call or text" },
        { icon: "message", text: "Text HOME to 741741 — Crisis Text Line (24/7)" },
    ],
    UK: [
        { icon: "phone", text: "999 — Police, fire, ambulance (life-threatening emergency)" },
        { icon: "phone", text: "116 123 — Samaritans, 24/7 crisis support" },
        { icon: "message", text: "85258 — Shout crisis text line, text SHOUT (24/7)" },
    ],
    INT: [
        { icon: "phone", text: "Local emergency services — check your country's emergency number" },
        { icon: "phone", text: "findahelpline.com — international crisis line directory" },
        { icon: "message", text: "crisistextline.org — crisis text support in many countries" },
    ],
};
/* ----------------------------- voice input ----------------------------- */
function useVoiceInput(onText) {
    const [listening, setListening] = useState(false);
    const [supported, setSupported] = useState(false);
    const recRef = useRef(null);
    useEffect(() => {
        const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
        setSupported(!!SR);
    }, []);
    const toggle = useCallback(() => {
        const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (!SR)
            return;
        if (listening) {
            recRef.current && recRef.current.stop();
            setListening(false);
            return;
        }
        try {
            const rec = new SR();
            rec.continuous = false;
            rec.interimResults = false;
            rec.lang = "en-US";
            rec.onresult = (e) => {
                const transcript = Array.from(e.results)
                    .map((r) => r[0].transcript)
                    .join(" ");
                onText(transcript);
            };
            rec.onend = () => setListening(false);
            rec.onerror = () => setListening(false);
            recRef.current = rec;
            rec.start();
            setListening(true);
        }
        catch (_a) {
            setListening(false);
        }
    }, [listening, onText]);
    return { listening, supported, toggle };
}
/* ----------------------------- shared UI bits ----------------------------- */
function GlobalStyle() {
    return (React.createElement("style", null, `
      @import url('https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,400;9..144,500;9..144,600&family=Inter:wght@400;500;600;700&family=IBM+Plex+Mono:wght@400;500&display=swap');
      @keyframes qr-fade { from { opacity:0; transform: translateY(8px); } to { opacity:1; transform: translateY(0); } }
      @keyframes qr-ambient { 0% { transform: scale(0.9); opacity:.22; } 50% { transform: scale(1.08); opacity:.4; } 100% { transform: scale(0.9); opacity:.22; } }
      .qr-screen { animation: qr-fade .45s ease both; }
      .qr-btn { transition: transform .15s ease, box-shadow .15s ease, background-color .15s ease; }
      .qr-btn:active { transform: scale(0.97); }
      * { box-sizing: border-box; }
      @media (prefers-reduced-motion: reduce) {
        .qr-screen { animation: none; }
        .qr-btn:active { transform: none; }
      }
    `));
}
function Chip({ selected, onClick, children, accent = COLOR.moss }) {
    return (React.createElement("button", { onClick: onClick, className: "qr-btn", style: {
            width: "100%",
            textAlign: "left",
            padding: "16px 18px",
            borderRadius: 18,
            border: `1.5px solid ${selected ? accent : COLOR.line}`,
            backgroundColor: selected ? accent : COLOR.card,
            color: selected ? "#FFFFFF" : COLOR.ink,
            fontFamily: FONT_BODY,
            fontSize: 16,
            fontWeight: 500,
            marginBottom: 10,
            boxShadow: selected ? "none" : "0 1px 2px rgba(43,52,48,0.04)",
            cursor: "pointer",
        } }, children));
}
function PrimaryButton({ onClick, children, disabled, color = COLOR.moss, full = true, icon }) {
    return (React.createElement("button", { onClick: onClick, disabled: disabled, className: "qr-btn", style: {
            width: full ? "100%" : "auto",
            padding: "15px 22px",
            borderRadius: 18,
            border: "none",
            backgroundColor: disabled ? COLOR.line : color,
            color: disabled ? COLOR.inkSoft : "#FFFFFF",
            fontFamily: FONT_BODY,
            fontWeight: 600,
            fontSize: 16,
            cursor: disabled ? "default" : "pointer",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 8,
        } },
        children,
        icon));
}
function GhostLink({ onClick, children, color = COLOR.inkSoft }) {
    return (React.createElement("button", { onClick: onClick, style: {
            background: "none",
            border: "none",
            color,
            fontFamily: FONT_BODY,
            fontSize: 14,
            textDecoration: "underline",
            textDecorationColor: COLOR.line,
            cursor: "pointer",
            padding: 8,
        } }, children));
}
function TopBar({ onBack, showNav, onTimeline, onSettings }) {
    return (React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 12, marginBottom: 18, minHeight: 28 } },
        onBack ? (React.createElement("button", { onClick: onBack, style: { background: "none", border: "none", cursor: "pointer", padding: 4, color: COLOR.ink } },
            React.createElement(ChevronLeft, { size: 22 }))) : (React.createElement("div", { style: { width: 22 } })),
        React.createElement("div", { style: { flex: 1 } }),
        showNav && (React.createElement("div", { style: { display: "flex", gap: 14 } },
            React.createElement("button", { onClick: onTimeline, style: { background: "none", border: "none", cursor: "pointer", color: COLOR.inkSoft } },
                React.createElement(BookOpen, { size: 20 })),
            React.createElement("button", { onClick: onSettings, style: { background: "none", border: "none", cursor: "pointer", color: COLOR.inkSoft } },
                React.createElement(SettingsIcon, { size: 20 }))))));
}
function EmergencyLink({ onClick }) {
    return (React.createElement("div", { style: { textAlign: "center", marginTop: 22 } },
        React.createElement("button", { onClick: onClick, style: {
                background: "none",
                border: "none",
                color: COLOR.roseDeep,
                fontFamily: FONT_BODY,
                fontSize: 13.5,
                cursor: "pointer",
                opacity: 0.85,
            } }, "If everything feels like too much right now \u2192")));
}
/* ----------------------------- screens ----------------------------- */
function SoftLink({ onClick, accent, label }) {
    return (React.createElement("button", { onClick: onClick, className: "qr-btn", style: {
            flex: "1 1 30%",
            minWidth: 100,
            border: `1.5px solid ${accent}`,
            background: COLOR.card,
            color: accent,
            borderRadius: 16,
            padding: "12px 10px",
            fontFamily: FONT_BODY,
            fontWeight: 600,
            fontSize: 13.5,
            cursor: "pointer",
        } }, label));
}
function BigChoice({ onClick, emoji, label, sub, color = COLOR.moss, filled = false }) {
    return (React.createElement("button", { onClick: onClick, className: "qr-btn", style: {
            width: "100%",
            textAlign: "left",
            display: "flex",
            alignItems: "center",
            gap: 15,
            background: filled ? color : COLOR.card,
            color: filled ? "#fff" : COLOR.ink,
            border: filled ? "none" : `1.5px solid ${color}`,
            borderRadius: 20,
            padding: "20px 20px",
            marginBottom: 13,
            cursor: "pointer",
        } },
        React.createElement("span", { style: { fontSize: 27, flexShrink: 0 } }, emoji),
        React.createElement("span", null,
            React.createElement("span", { style: { display: "block", fontFamily: FONT_DISPLAY, fontWeight: 600, fontSize: 18, lineHeight: 1.3 } }, label),
            sub && (React.createElement("span", { style: { display: "block", fontFamily: FONT_BODY, fontSize: 13, opacity: filled ? 0.9 : 0.7, color: filled ? "#fff" : COLOR.inkSoft, marginTop: 3 } }, sub)))));
}
/* ----------------------------- setup screen (first launch) ----------------------------- */
function SetupScreen({ onDone }) {
    const [yourName, setYourName] = useState("");
    const [personName, setPersonName] = useState("");
    const [country, setCountry] = useState("AU");
    const [step, setStep] = useState(1);
    const inputStyle = {
        width: "100%",
        borderRadius: 14,
        border: `1.5px solid ${COLOR.line}`,
        padding: "13px 15px",
        fontFamily: FONT_BODY,
        fontSize: 16,
        backgroundColor: COLOR.card,
        color: COLOR.ink,
        marginBottom: 10,
        outline: "none",
    };
    const countries = [
        { code: "AU", label: "🇦🇺 Australia" },
        { code: "US", label: "🇺🇸 United States" },
        { code: "UK", label: "🇬🇧 United Kingdom" },
        { code: "INT", label: "🌍 Somewhere else" },
    ];
    if (step === 1)
        return (React.createElement("div", { className: "qr-screen" },
            React.createElement("div", { style: { minHeight: 30 } }),
            React.createElement("p", { style: { fontFamily: FONT_DISPLAY, fontStyle: "italic", fontSize: 14, color: COLOR.mossDeep, margin: "0 0 4px" } }, "welcome"),
            React.createElement("h1", { style: { fontFamily: FONT_DISPLAY, fontWeight: 500, fontSize: 28, color: COLOR.ink, margin: "0 0 10px", lineHeight: 1.3 } }, "Ground Floor"),
            React.createElement("p", { style: { fontFamily: FONT_BODY, color: COLOR.inkSoft, fontSize: 15, marginBottom: 30, lineHeight: 1.6 } }, "A gentle, private space to check in with yourself. Just a few quick things to set it up for you."),
            React.createElement(Label, null, "What's your name?"),
            React.createElement("input", { autoFocus: true, value: yourName, onChange: (e) => setYourName(e.target.value), placeholder: "Your name", style: inputStyle }),
            React.createElement("p", { style: { fontFamily: FONT_BODY, fontSize: 12.5, color: COLOR.inkSoft, margin: "0 0 26px", lineHeight: 1.5 } }, "This is just used to personalise the app. It stays on your device."),
            React.createElement(PrimaryButton, { onClick: () => setStep(2), disabled: !yourName.trim() }, "Next")));
    if (step === 2)
        return (React.createElement("div", { className: "qr-screen" },
            React.createElement(TopBar, { onBack: () => setStep(1) }),
            React.createElement("h2", { style: { fontFamily: FONT_DISPLAY, fontWeight: 500, fontSize: 24, color: COLOR.ink, margin: "8px 0 8px" } }, "Who's your person?"),
            React.createElement("p", { style: { fontFamily: FONT_BODY, color: COLOR.inkSoft, fontSize: 14, marginBottom: 24, lineHeight: 1.6 } }, "Someone you trust \u2014 a partner, friend, family member. The app has a section for their words, and uses their name when it suggests reaching out."),
            React.createElement(Label, null, "Their name"),
            React.createElement("input", { autoFocus: true, value: personName, onChange: (e) => setPersonName(e.target.value), placeholder: "Their name", style: inputStyle }),
            React.createElement("p", { style: { fontFamily: FONT_BODY, fontSize: 12.5, color: COLOR.inkSoft, margin: "0 0 26px", lineHeight: 1.5 } }, "You can add a second person later in Settings. Skip this if you'd rather not name anyone right now."),
            React.createElement(PrimaryButton, { onClick: () => setStep(3), disabled: !personName.trim() }, "Next"),
            React.createElement("div", { style: { textAlign: "center", marginTop: 10 } },
                React.createElement(GhostLink, { onClick: () => setStep(3) }, "Skip for now"))));
    return (React.createElement("div", { className: "qr-screen" },
        React.createElement(TopBar, { onBack: () => setStep(2) }),
        React.createElement("h2", { style: { fontFamily: FONT_DISPLAY, fontWeight: 500, fontSize: 24, color: COLOR.ink, margin: "8px 0 8px" } }, "Where are you based?"),
        React.createElement("p", { style: { fontFamily: FONT_BODY, color: COLOR.inkSoft, fontSize: 14, marginBottom: 22, lineHeight: 1.6 } }, "So the app shows the right crisis support numbers if you ever need them."),
        React.createElement("div", { style: { marginBottom: 26 } }, countries.map((c) => (React.createElement("button", { key: c.code, onClick: () => setCountry(c.code), className: "qr-btn", style: {
                width: "100%",
                textAlign: "left",
                padding: "14px 18px",
                borderRadius: 16,
                border: `1.5px solid ${country === c.code ? COLOR.moss : COLOR.line}`,
                backgroundColor: country === c.code ? COLOR.moss : COLOR.card,
                color: country === c.code ? "#fff" : COLOR.ink,
                fontFamily: FONT_BODY,
                fontSize: 15,
                fontWeight: 500,
                marginBottom: 9,
                cursor: "pointer",
            } }, c.label)))),
        React.createElement(PrimaryButton, { onClick: () => onDone({ yourName: yourName.trim(), personName: personName.trim(), country }) }, "Take me in")));
}
function StartScreen({ yourName, onAlone, onCalm, onWords, onSort, onLook, onSpiraling }) {
    return (React.createElement("div", { className: "qr-screen" },
        React.createElement("div", { style: { minHeight: 40 } }),
        React.createElement("p", { style: { fontFamily: FONT_DISPLAY, fontStyle: "italic", fontSize: 14, color: COLOR.mossDeep, margin: "0 0 4px" } }, yourName ? `for ${yourName}` : "for you"),
        React.createElement("h1", { style: { fontFamily: FONT_DISPLAY, fontWeight: 500, fontSize: 29, lineHeight: 1.25, color: COLOR.ink, margin: "0 0 8px" } }, "Hey. I'm here."),
        React.createElement("p", { style: { fontFamily: FONT_BODY, color: COLOR.inkSoft, fontSize: 15, marginBottom: 26, lineHeight: 1.5 } }, "No need to figure anything out. What would help most right now?"),
        React.createElement(BigChoice, { onClick: onAlone, emoji: "\uD83E\uDEC2", label: "I just need to feel less alone", color: COLOR.rose, filled: true }),
        React.createElement(BigChoice, { onClick: onCalm, emoji: "\uD83C\uDF2C\uFE0F", label: "Help me calm down", color: COLOR.moss }),
        React.createElement(BigChoice, { onClick: onWords, emoji: "\uD83D\uDCAC", label: "I can't find the words", color: COLOR.roseDeep }),
        React.createElement(BigChoice, { onClick: onSort, emoji: "\uD83D\uDE23", label: "My head is loud \u2014 help me sort it", color: COLOR.mossDeep }),
        React.createElement(BigChoice, { onClick: onSpiraling, emoji: "\uD83C\uDF00", label: "I'm spiralling right now", color: COLOR.roseDeep }),
        React.createElement("div", { style: { textAlign: "center", marginTop: 8 } },
            React.createElement(GhostLink, { onClick: onLook }, "I'm okay, just looking around"))));
}
function LessAloneScreen({ trustedName, onHug, onWords, onBack }) {
    const name = (trustedName === null || trustedName === void 0 ? void 0 : trustedName.trim()) ? trustedName.trim() : "your person";
    return (React.createElement("div", { className: "qr-screen" },
        React.createElement(TopBar, { onBack: onBack }),
        React.createElement("h2", { style: { fontFamily: FONT_DISPLAY, fontWeight: 500, fontSize: 23, color: COLOR.ink, margin: "16px 0 8px" } }, "I've got you."),
        React.createElement("p", { style: { fontFamily: FONT_BODY, color: COLOR.inkSoft, fontSize: 15, marginBottom: 26, lineHeight: 1.5 } }, "What would feel better right now?"),
        React.createElement(BigChoice, { onClick: onHug, emoji: "\uD83E\uDD17", label: `A hug from ${name}`, color: COLOR.rose, filled: true }),
        React.createElement(BigChoice, { onClick: onWords, emoji: "\u2764\uFE0F", label: `Hear something ${name} would say`, color: COLOR.roseDeep })));
}
function EmotionPickScreen({ onPick, onBack }) {
    return (React.createElement("div", { className: "qr-screen" },
        React.createElement(TopBar, { onBack: onBack }),
        React.createElement("h2", { style: { fontFamily: FONT_DISPLAY, fontWeight: 500, fontSize: 24, color: COLOR.ink, margin: "12px 0 6px", lineHeight: 1.3 } }, "What feels loudest right now?"),
        React.createElement("p", { style: { fontFamily: FONT_BODY, color: COLOR.inkSoft, fontSize: 14, marginBottom: 20 } }, "Just tap whatever's closest. There's no wrong answer."),
        React.createElement("div", null, EMOTIONS.map((e) => (React.createElement(Chip, { key: e.key, onClick: () => onPick(e.key), selected: false },
            React.createElement("span", { style: { fontSize: 19, marginRight: 10 } }, e.emoji),
            e.label))))));
}
function HomeScreen({ yourName, onPick, onBack, onTimeline, onSettings, onEmergency, onAnchors, onMyAffirmations, onAnalogies, onReflections, onShared, onCalm, onQuickWords, onLauraVoice, onTranslator, onBreatheRoom, onStableFacts, onNotice, onSpiraling, entryCount, trustedName }) {
    return (React.createElement("div", { className: "qr-screen" },
        React.createElement(TopBar, { onBack: onBack, showNav: true, onTimeline: onTimeline, onSettings: onSettings }),
        React.createElement("p", { style: { fontFamily: FONT_DISPLAY, fontStyle: "italic", fontSize: 14, color: COLOR.mossDeep, margin: "0 0 2px" } }, yourName ? `for ${yourName}` : "for you"),
        React.createElement("h1", { style: {
                fontFamily: FONT_DISPLAY,
                fontWeight: 500,
                fontSize: 27,
                lineHeight: 1.3,
                color: COLOR.ink,
                margin: "8px 0 6px",
                position: "relative",
                zIndex: 1,
            } }, "Everything here, gently"),
        React.createElement("p", { style: { fontFamily: FONT_BODY, color: COLOR.inkSoft, fontSize: 14, marginBottom: 18 } }, "Take whatever you need. Nothing here is a to-do."),
        React.createElement("div", { style: { display: "flex", gap: 10, marginBottom: 22 } },
            React.createElement("button", { onClick: onCalm, className: "qr-btn", style: {
                    flex: 1,
                    background: COLOR.moss,
                    color: "#fff",
                    border: "none",
                    borderRadius: 18,
                    padding: "16px 14px",
                    fontFamily: FONT_BODY,
                    fontWeight: 600,
                    fontSize: 14.5,
                    cursor: "pointer",
                    lineHeight: 1.3,
                } }, "\uD83E\uDEC1 Calm my brain"),
            React.createElement("button", { onClick: onQuickWords, className: "qr-btn", style: {
                    flex: 1,
                    background: COLOR.rose,
                    color: "#fff",
                    border: "none",
                    borderRadius: 18,
                    padding: "16px 14px",
                    fontFamily: FONT_BODY,
                    fontWeight: 600,
                    fontSize: 14.5,
                    cursor: "pointer",
                    lineHeight: 1.3,
                } }, "\uD83D\uDCAC If I can't find the words")),
        React.createElement("button", { onClick: onBreatheRoom, className: "qr-btn", style: {
                width: "100%",
                background: COLOR.card,
                color: COLOR.mossDeep,
                border: `1.5px solid ${COLOR.moss}`,
                borderRadius: 18,
                padding: "15px 16px",
                fontFamily: FONT_BODY,
                fontWeight: 600,
                fontSize: 14.5,
                cursor: "pointer",
                marginBottom: 10,
            } }, "\uD83E\uDEC2 Take the weight off"),
        React.createElement("button", { onClick: onSpiraling, className: "qr-btn", style: {
                width: "100%",
                background: COLOR.card,
                color: COLOR.roseDeep,
                border: `1.5px solid ${COLOR.roseDeep}`,
                borderRadius: 18,
                padding: "15px 16px",
                fontFamily: FONT_BODY,
                fontWeight: 600,
                fontSize: 14.5,
                cursor: "pointer",
                marginBottom: 22,
            } }, "\uD83C\uDF00 I'm spiralling \u2014 help"),
        React.createElement("p", { style: { fontFamily: FONT_BODY, fontSize: 12.5, color: COLOR.inkSoft, margin: "0 0 10px", fontWeight: 600 } }, "Or, if you want to put a name to it:"),
        React.createElement("div", null, EMOTIONS.map((e) => (React.createElement(Chip, { key: e.key, onClick: () => onPick(e.key), selected: false },
            React.createElement("span", { style: { fontSize: 19, marginRight: 10 } }, e.emoji),
            e.label)))),
        React.createElement("p", { style: { fontFamily: FONT_BODY, fontSize: 12.5, color: COLOR.inkSoft, margin: "18px 0 9px", textAlign: "center" } }, "Or, if you just need something steadying:"),
        React.createElement("div", { style: { display: "flex", gap: 9, flexWrap: "wrap" } },
            React.createElement(SoftLink, { onClick: onLauraVoice, accent: COLOR.roseDeep, label: `❤️ What ${trustedName ? trustedName : "your person"} would say` }),
            React.createElement(SoftLink, { onClick: onTranslator, accent: COLOR.mossDeep, label: "\uD83E\uDDE0 Brain translator" }),
            React.createElement(SoftLink, { onClick: onAnchors, accent: COLOR.roseDeep, label: "\u2693 Anchors" }),
            React.createElement(SoftLink, { onClick: onMyAffirmations, accent: COLOR.mossDeep, label: "\uD83C\uDF31 My own affirmations" }),
            React.createElement(SoftLink, { onClick: onShared, accent: COLOR.rose, label: "\uD83D\uDCAC Our words" }),
            React.createElement(SoftLink, { onClick: onReflections, accent: COLOR.mossDeep, label: "\uD83C\uDF31 Gentle reminders" }),
            React.createElement(SoftLink, { onClick: onAnalogies, accent: COLOR.moss, label: "\uD83C\uDF0A Steadying images" }),
            React.createElement(SoftLink, { onClick: onStableFacts, accent: COLOR.moss, label: "\uD83D\uDCCC Things that are true" }),
            React.createElement(SoftLink, { onClick: onNotice, accent: COLOR.mossDeep, label: "\u2728 Notice one small thing" })),
        React.createElement(EmergencyLink, { onClick: onEmergency }),
        entryCount > 0 && (React.createElement("p", { style: { textAlign: "center", fontFamily: FONT_MONO, fontSize: 11, color: COLOR.inkSoft, marginTop: 24 } },
            entryCount,
            " check-in",
            entryCount === 1 ? "" : "s",
            " saved"))));
}
function MultiSelectScreen({ title, subtitle, options, selected, toggle, onContinue, onSkip, onBack, extraCrisis, onCrisisPick, continueLabel = "Okay", }) {
    return (React.createElement("div", { className: "qr-screen" },
        React.createElement(TopBar, { onBack: onBack }),
        React.createElement("h2", { style: { fontFamily: FONT_DISPLAY, fontWeight: 500, fontSize: 22, color: COLOR.ink, margin: "8px 0 4px" } }, title),
        subtitle && React.createElement("p", { style: { fontFamily: FONT_BODY, color: COLOR.inkSoft, fontSize: 14, marginBottom: 18 } }, subtitle),
        React.createElement("div", { style: { display: "flex", flexWrap: "wrap", gap: 10 } }, options.map((opt, i) => {
            const text = typeof opt === "string" ? opt : opt.text;
            const isSel = selected.includes(i);
            return (React.createElement("button", { key: i, onClick: () => toggle(i), className: "qr-btn", style: {
                    border: `1.5px solid ${isSel ? COLOR.moss : COLOR.line}`,
                    backgroundColor: isSel ? COLOR.moss : COLOR.card,
                    color: isSel ? "#fff" : COLOR.ink,
                    borderRadius: 999,
                    padding: "12px 18px",
                    fontFamily: FONT_BODY,
                    fontSize: 14.5,
                    fontWeight: 500,
                    cursor: "pointer",
                    boxShadow: isSel ? "none" : "0 1px 2px rgba(43,52,48,0.05)",
                } }, text));
        })),
        extraCrisis && (React.createElement("div", { style: { marginTop: 24, paddingTop: 16, borderTop: `1px solid ${COLOR.line}` } },
            React.createElement("p", { style: { fontFamily: FONT_BODY, fontSize: 12.5, color: COLOR.inkSoft, marginBottom: 8 } }, "Or, if it's heavier than any of that right now:"),
            React.createElement("div", { style: { display: "flex", flexWrap: "wrap", gap: 8 } }, CRISIS_PROMPTS.map((c) => (React.createElement("button", { key: c, onClick: () => onCrisisPick(c), className: "qr-btn", style: {
                    border: `1.5px solid ${COLOR.roseDeep}55`,
                    background: COLOR.card,
                    color: COLOR.roseDeep,
                    borderRadius: 999,
                    padding: "9px 14px",
                    fontSize: 13.5,
                    fontFamily: FONT_BODY,
                    cursor: "pointer",
                } }, c)))))),
        React.createElement("div", { style: { marginTop: 26 } },
            React.createElement(PrimaryButton, { onClick: onContinue }, continueLabel),
            React.createElement("div", { style: { textAlign: "center", marginTop: 10 } },
                React.createElement(GhostLink, { onClick: onSkip }, "Skip this")))));
}
function SummaryScreen({ scores, onContinue, onBack }) {
    const top = topKeys(scores, 3);
    const labels = top.map((k) => { var _a; return (_a = EMOTION_BY_KEY[k]) === null || _a === void 0 ? void 0 : _a.label.toLowerCase(); });
    let reflection = "Hard to say yet — and that's completely fine.";
    if (labels.length === 1)
        reflection = `Mostly ${labels[0]}.`;
    if (labels.length === 2)
        reflection = `Mostly ${labels[0]}, with some ${labels[1]} mixed in.`;
    if (labels.length === 3)
        reflection = `Mostly ${labels[0]}, with some ${labels[1]} and ${labels[2]} underneath.`;
    return (React.createElement("div", { className: "qr-screen" },
        React.createElement(TopBar, { onBack: onBack }),
        React.createElement("h2", { style: { fontFamily: FONT_DISPLAY, fontWeight: 500, fontSize: 22, color: COLOR.ink, margin: "8px 0 14px" } }, "Here's what I'm picking up on"),
        React.createElement("div", { style: { backgroundColor: COLOR.card, borderRadius: 18, padding: "20px 20px", border: `1px solid ${COLOR.line}` } },
            React.createElement("p", { style: { fontFamily: FONT_DISPLAY, fontWeight: 500, fontSize: 18, color: COLOR.ink, margin: 0, lineHeight: 1.5 } }, reflection),
            top.length > 0 && (React.createElement("div", { style: { display: "flex", gap: 8, marginTop: 14, flexWrap: "wrap" } }, top.map((k) => {
                var _a, _b;
                return (React.createElement("span", { key: k, style: { fontSize: 13, fontFamily: FONT_BODY, color: COLOR.inkSoft, backgroundColor: COLOR.mist, borderRadius: 999, padding: "5px 12px" } }, (_a = EMOTION_BY_KEY[k]) === null || _a === void 0 ? void 0 :
                    _a.emoji,
                    " ", (_b = EMOTION_BY_KEY[k]) === null || _b === void 0 ? void 0 :
                    _b.label));
            })))),
        React.createElement("p", { style: { fontFamily: FONT_BODY, fontSize: 13.5, color: COLOR.inkSoft, marginTop: 14, lineHeight: 1.5 } }, "Just a reflection of what you tapped, not a diagnosis. You know yourself better than this does."),
        React.createElement("div", { style: { marginTop: 22 } },
            React.createElement(PrimaryButton, { onClick: onContinue }, "That sounds about right"))));
}
function CopingScreen({ scores, onContinue, onBack }) {
    const top = topKeys(scores, 2);
    const items = [];
    top.forEach((k) => { var _a; return (_a = COPING[k]) === null || _a === void 0 ? void 0 : _a.forEach((c) => { if (!items.includes(c))
        items.push(c); }); });
    const list = items.length ? items.slice(0, 6) : COPING.unsure;
    return (React.createElement("div", { className: "qr-screen" },
        React.createElement(TopBar, { onBack: onBack }),
        React.createElement("h2", { style: { fontFamily: FONT_DISPLAY, fontWeight: 500, fontSize: 22, color: COLOR.ink, margin: "8px 0 4px" } }, "A few small things that might help"),
        React.createElement("p", { style: { fontFamily: FONT_BODY, color: COLOR.inkSoft, fontSize: 14, marginBottom: 18 } }, "Pick one. Not all of them \u2014 just one."),
        React.createElement("div", null, list.map((c, i) => (React.createElement("div", { key: i, style: {
                backgroundColor: COLOR.card,
                border: `1px solid ${COLOR.line}`,
                borderRadius: 16,
                padding: "14px 16px",
                marginBottom: 9,
                fontFamily: FONT_BODY,
                fontSize: 15,
                color: COLOR.ink,
                display: "flex",
                gap: 10,
            } },
            React.createElement("span", { style: { color: COLOR.moss, fontWeight: 700 } }, "\u00B7"),
            c)))),
        React.createElement("div", { style: { marginTop: 18 } },
            React.createElement(PrimaryButton, { onClick: onContinue }, "Okay"))));
}
function RelationshipAskScreen({ trustedName, secondName, onYes, onNo, onAnchors, onBack }) {
    const primary = (trustedName === null || trustedName === void 0 ? void 0 : trustedName.trim()) ? trustedName.trim() : "someone you trust";
    const second = secondName === null || secondName === void 0 ? void 0 : secondName.trim();
    return (React.createElement("div", { className: "qr-screen" },
        React.createElement(TopBar, { onBack: onBack }),
        React.createElement("h2", { style: { fontFamily: FONT_DISPLAY, fontWeight: 500, fontSize: 22, color: COLOR.ink, margin: "8px 0 18px" } }, second ? "Would it help to reach out to someone?" : `Would talking to ${primary} help?`),
        second ? (React.createElement(React.Fragment, null,
            React.createElement("p", { style: { fontFamily: FONT_BODY, color: COLOR.inkSoft, fontSize: 14, marginBottom: 14 } }, "Who feels right to talk to?"),
            React.createElement(PrimaryButton, { onClick: () => onYes(primary), color: COLOR.rose }, `Help me say something to ${primary}`),
            React.createElement("div", { style: { height: 10 } }),
            React.createElement(PrimaryButton, { onClick: () => onYes(second), color: COLOR.roseDeep }, `Help me say something to ${second}`),
            React.createElement("div", { style: { height: 10 } }),
            React.createElement(PrimaryButton, { onClick: onNo, color: COLOR.mossDeep }, "Not right now"))) : (React.createElement(React.Fragment, null,
            React.createElement(PrimaryButton, { onClick: () => onYes(primary), color: COLOR.rose }, "Yes, help me say something"),
            React.createElement("div", { style: { height: 10 } }),
            React.createElement(PrimaryButton, { onClick: onNo, color: COLOR.mossDeep }, "Not right now"))),
        React.createElement("div", { style: { textAlign: "center", marginTop: 14 } },
            React.createElement(GhostLink, { onClick: onAnchors, color: COLOR.roseDeep },
                "Or read a few things ",
                primary,
                " has said \u2192"))));
}
function PhrasePickScreen({ recipient, selected, toggle, onContinue, onBack }) {
    const who = (recipient === null || recipient === void 0 ? void 0 : recipient.trim()) ? recipient.trim() : "them";
    return (React.createElement("div", { className: "qr-screen" },
        React.createElement(TopBar, { onBack: onBack }),
        React.createElement("h2", { style: { fontFamily: FONT_DISPLAY, fontWeight: 500, fontSize: 22, color: COLOR.ink, margin: "8px 0 4px" } },
            "What do you want ",
            who,
            " to know?"),
        React.createElement("p", { style: { fontFamily: FONT_BODY, color: COLOR.inkSoft, fontSize: 14, marginBottom: 18 } }, "Tap as many as fit."),
        React.createElement("div", { style: { display: "flex", flexWrap: "wrap", gap: 10 } }, RELATIONSHIP_PHRASES.map((p, i) => {
            const isSel = selected.includes(i);
            return (React.createElement("button", { key: i, onClick: () => toggle(i), className: "qr-btn", style: {
                    border: `1.5px solid ${isSel ? COLOR.rose : COLOR.line}`,
                    backgroundColor: isSel ? COLOR.rose : COLOR.card,
                    color: isSel ? "#fff" : COLOR.ink,
                    borderRadius: 999,
                    padding: "12px 18px",
                    fontFamily: FONT_BODY,
                    fontSize: 14.5,
                    fontWeight: 500,
                    cursor: "pointer",
                    boxShadow: isSel ? "none" : "0 1px 2px rgba(43,52,48,0.05)",
                } }, p));
        })),
        React.createElement("div", { style: { marginTop: 18 } },
            React.createElement(PrimaryButton, { onClick: onContinue, color: COLOR.rose }, "Build my message"))));
}
function MessageScreen({ message, setMessage, trustedName, onBack, onDone }) {
    const [copied, setCopied] = useState(false);
    const { listening, supported, toggle } = useVoiceInput((t) => setMessage((m) => (m ? m + " " + t : t)));
    const name = (trustedName === null || trustedName === void 0 ? void 0 : trustedName.trim()) ? trustedName.trim() : "them";
    function copy() {
        var _a;
        (_a = navigator.clipboard) === null || _a === void 0 ? void 0 : _a.writeText(message).then(() => {
            setCopied(true);
            setTimeout(() => setCopied(false), 1800);
        });
    }
    return (React.createElement("div", { className: "qr-screen" },
        React.createElement(TopBar, { onBack: onBack }),
        React.createElement("h2", { style: { fontFamily: FONT_DISPLAY, fontWeight: 500, fontSize: 22, color: COLOR.ink, margin: "8px 0 4px" } },
            "Here's a message for ",
            name),
        React.createElement("p", { style: { fontFamily: FONT_BODY, color: COLOR.inkSoft, fontSize: 14, marginBottom: 14 } }, "Edit it however you like \u2014 this is just a starting point."),
        React.createElement("div", { style: { position: "relative" } },
            React.createElement("textarea", { value: message, onChange: (e) => setMessage(e.target.value), rows: 6, style: {
                    width: "100%",
                    borderRadius: 16,
                    border: `1.5px solid ${COLOR.line}`,
                    backgroundColor: COLOR.card,
                    padding: "14px 16px",
                    fontFamily: FONT_BODY,
                    fontSize: 15.5,
                    color: COLOR.ink,
                    resize: "vertical",
                    lineHeight: 1.5,
                } }),
            supported && (React.createElement("button", { onClick: toggle, title: "Voice input", style: {
                    position: "absolute",
                    bottom: 10,
                    right: 10,
                    background: listening ? COLOR.rose : COLOR.mist,
                    border: `1px solid ${COLOR.line}`,
                    borderRadius: 999,
                    padding: 8,
                    cursor: "pointer",
                    color: listening ? "#fff" : COLOR.inkSoft,
                } }, listening ? React.createElement(MicOff, { size: 16 }) : React.createElement(Mic, { size: 16 })))),
        React.createElement("div", { style: { display: "flex", gap: 10, marginTop: 14 } },
            React.createElement(PrimaryButton, { onClick: copy, color: COLOR.mossDeep, icon: copied ? React.createElement(Check, { size: 16 }) : React.createElement(Copy, { size: 16 }) }, copied ? "Copied" : "Copy")),
        React.createElement("div", { style: { marginTop: 18 } },
            React.createElement(PrimaryButton, { onClick: onDone, color: COLOR.rose, icon: React.createElement(ArrowRight, { size: 16 }) }, "Save this check-in"))));
}
function JournalLogScreen({ draft, setDraft, onSave, onSkip, onBack }) {
    return (React.createElement("div", { className: "qr-screen" },
        React.createElement(TopBar, { onBack: onBack }),
        React.createElement("h2", { style: { fontFamily: FONT_DISPLAY, fontWeight: 500, fontSize: 22, color: COLOR.ink, margin: "8px 0 4px" } }, "Want to leave a small note for later you?"),
        React.createElement("p", { style: { fontFamily: FONT_BODY, color: COLOR.inkSoft, fontSize: 14, marginBottom: 18 } }, "Totally optional. Just a few taps, nothing to write."),
        React.createElement(Label, null,
            "Stress level: ",
            draft.stress,
            "/10"),
        React.createElement("input", { type: "range", min: 0, max: 10, value: draft.stress, onChange: (e) => setDraft((d) => (Object.assign(Object.assign({}, d), { stress: Number(e.target.value) }))), style: { width: "100%", marginBottom: 18, accentColor: COLOR.moss } }),
        React.createElement(Label, null, "Did you eat today?"),
        React.createElement(PillRow, { options: ATE_OPTIONS, value: draft.ate, onChange: (v) => setDraft((d) => (Object.assign(Object.assign({}, d), { ate: v }))) }),
        React.createElement(Label, null, "How much did you sleep?"),
        React.createElement(PillRow, { options: SLEEP_BANDS, value: draft.sleep, onChange: (v) => setDraft((d) => (Object.assign(Object.assign({}, d), { sleep: v }))) }),
        React.createElement("div", { style: { marginTop: 22 } },
            React.createElement(PrimaryButton, { onClick: onSave }, "Save this"),
            React.createElement("div", { style: { textAlign: "center", marginTop: 10 } },
                React.createElement(GhostLink, { onClick: onSkip }, "Skip \u2014 I'm done for now")))));
}
function Label({ children }) {
    return (React.createElement("p", { style: { fontFamily: FONT_BODY, fontSize: 13, fontWeight: 600, color: COLOR.ink, marginBottom: 8 } }, children));
}
function PillRow({ options, value, onChange }) {
    return (React.createElement("div", { style: { display: "flex", gap: 8, marginBottom: 18, flexWrap: "wrap" } }, options.map((o) => (React.createElement("button", { key: o, onClick: () => onChange(o), className: "qr-btn", style: {
            border: `1.5px solid ${value === o ? COLOR.moss : COLOR.line}`,
            backgroundColor: value === o ? COLOR.moss : COLOR.card,
            color: value === o ? "#fff" : COLOR.ink,
            borderRadius: 14,
            padding: "9px 14px",
            fontFamily: FONT_BODY,
            fontSize: 14,
            cursor: "pointer",
        } }, o)))));
}
function SavedScreen({ onHome, onTimeline }) {
    return (React.createElement("div", { className: "qr-screen", style: { textAlign: "center", paddingTop: 40 } },
        React.createElement("div", { style: { fontSize: 38, marginBottom: 12 } }, "\uD83C\uDF3F"),
        React.createElement("h2", { style: { fontFamily: FONT_DISPLAY, fontWeight: 500, fontSize: 22, color: COLOR.ink, marginBottom: 8 } }, "Saved."),
        React.createElement("p", { style: { fontFamily: FONT_BODY, color: COLOR.inkSoft, fontSize: 14, marginBottom: 26 } }, "That's it for now. You don't have to do anything else."),
        React.createElement(PrimaryButton, { onClick: onTimeline, color: COLOR.mossDeep }, "View my timeline"),
        React.createElement("div", { style: { height: 10 } }),
        React.createElement(PrimaryButton, { onClick: onHome, color: COLOR.moss }, "Start a new check-in")));
}
function TimelineScreen({ entries, onBack, onClear }) {
    const chartData = entries
        .slice()
        .reverse()
        .map((e, i) => ({ idx: i + 1, stress: e.stress, label: e.date }));
    /* ---- mood pattern insights ---- */
    const insights = [];
    const avg = (arr) => arr.length ? arr.reduce((s, e) => s + e.stress, 0) / arr.length : null;
    // 1. Sleep vs stress
    const withSleep = entries.filter((e) => e.sleep);
    const lowSleep = withSleep.filter((e) => sleepHoursFromBand(e.sleep) < 6);
    const goodSleep = withSleep.filter((e) => sleepHoursFromBand(e.sleep) >= 6);
    if (lowSleep.length >= 2 && goodSleep.length >= 2) {
        const diff = avg(lowSleep) - avg(goodSleep);
        if (diff >= 1.5)
            insights.push("Your stress runs noticeably higher on days after short sleep. Sleep is doing more for you than it might feel like.");
        else if (diff >= 0.8)
            insights.push("There's a mild pattern — stress tends to be a little higher after less sleep.");
    }
    // 2. Eating vs stress
    const withAte = entries.filter((e) => e.ate);
    const noFood = withAte.filter((e) => e.ate === "No");
    const ateWell = withAte.filter((e) => e.ate === "Yes");
    if (noFood.length >= 2 && ateWell.length >= 2) {
        const diff = avg(noFood) - avg(ateWell);
        if (diff >= 1.5)
            insights.push("On days you haven't eaten, your stress tends to be higher. Your body is part of this too.");
        else if (diff >= 0.8)
            insights.push("There's a small pattern — stress is a bit lower on days you've eaten.");
    }
    // 3. Most common emotion
    const emotionCounts = {};
    entries.forEach((e) => { if (e.emotion)
        emotionCounts[e.emotion] = (emotionCounts[e.emotion] || 0) + 1; });
    const topEmotion = Object.entries(emotionCounts).sort((a, b) => b[1] - a[1])[0];
    if (topEmotion && topEmotion[1] >= 3) {
        insights.push(`"${topEmotion[0]}" has come up most often in your check-ins — ${topEmotion[1]} times. That one might be worth sitting with.`);
    }
    // 4. Stress trend (last 5 vs previous 5)
    if (entries.length >= 6) {
        const recent = entries.slice(0, 5);
        const older = entries.slice(5, 10);
        const recentAvg = avg(recent);
        const olderAvg = avg(older);
        if (olderAvg !== null) {
            const diff = recentAvg - olderAvg;
            if (diff <= -1.5)
                insights.push("Your stress has been trending lower lately. Something is helping — worth noticing what.");
            else if (diff >= 1.5)
                insights.push("Your stress has been a bit higher lately than it was. That's worth being gentle with yourself about.");
        }
    }
    // 5. Check-in frequency
    if (entries.length >= 3) {
        const daysSinceFirst = Math.max(1, Math.round((Date.now() - new Date(entries[entries.length - 1].id)) / (1000 * 60 * 60 * 24)));
        const freq = entries.length / daysSinceFirst;
        if (freq >= 0.8)
            insights.push("You've been checking in regularly. That consistency is worth something.");
    }
    // 6. High-stress days — what emotion appeared
    const highStress = entries.filter((e) => e.stress >= 7 && e.emotion);
    const hsEmotions = {};
    highStress.forEach((e) => { hsEmotions[e.emotion] = (hsEmotions[e.emotion] || 0) + 1; });
    const topHsEmotion = Object.entries(hsEmotions).sort((a, b) => b[1] - a[1])[0];
    if (topHsEmotion && topHsEmotion[1] >= 2) {
        insights.push(`On your highest-stress days, "${topHsEmotion[0]}" shows up most. That might be a signal worth watching for.`);
    }
    return (React.createElement("div", { className: "qr-screen" },
        React.createElement(TopBar, { onBack: onBack }),
        React.createElement("h2", { style: { fontFamily: FONT_DISPLAY, fontWeight: 500, fontSize: 22, color: COLOR.ink, margin: "8px 0 16px" } }, "Your timeline"),
        entries.length === 0 && (React.createElement("p", { style: { fontFamily: FONT_BODY, color: COLOR.inkSoft, fontSize: 14 } }, "Nothing saved yet. Check-ins you save will show up here.")),
        entries.length >= 2 && (React.createElement("div", { style: { height: 140, marginBottom: 18, backgroundColor: COLOR.card, borderRadius: 16, padding: "10px 6px", border: `1px solid ${COLOR.line}` } },
            React.createElement(StressTrendChart, { data: chartData, color: COLOR.moss, gridColor: COLOR.line, textColor: COLOR.inkSoft, fontMono: FONT_MONO, fontBody: FONT_BODY }))),
        insights.length > 0 && (React.createElement("div", { style: { marginBottom: 18 } },
            React.createElement("p", { style: { fontFamily: FONT_BODY, fontSize: 12, fontWeight: 600, color: COLOR.inkSoft, margin: "0 0 8px", textTransform: "uppercase", letterSpacing: 0.5 } }, "Patterns"),
            insights.map((ins, i) => (React.createElement("div", { key: i, style: {
                    backgroundColor: COLOR.dawnSoft + "55",
                    border: `1px solid ${COLOR.dawn}`,
                    borderRadius: 14,
                    padding: "11px 14px",
                    marginBottom: 8,
                    fontFamily: FONT_BODY,
                    fontSize: 13.5,
                    color: COLOR.ink,
                    lineHeight: 1.55,
                    display: "flex",
                    gap: 8,
                } },
                React.createElement("span", { style: { flexShrink: 0 } }, "\uD83D\uDCA1"),
                React.createElement("span", null, ins)))))),
        entries.length >= 3 && insights.length === 0 && (React.createElement("div", { style: { backgroundColor: COLOR.card, border: `1px solid ${COLOR.line}`, borderRadius: 14, padding: "11px 14px", marginBottom: 18, fontFamily: FONT_BODY, fontSize: 13.5, color: COLOR.inkSoft, lineHeight: 1.55 } }, "Keep checking in \u2014 patterns will surface once there's more to work with.")),
        entries.map((e) => (React.createElement("div", { key: e.id, style: { backgroundColor: COLOR.card, border: `1px solid ${COLOR.line}`, borderRadius: 16, padding: "14px 16px", marginBottom: 10 } },
            React.createElement("div", { style: { fontFamily: FONT_MONO, fontSize: 11, color: COLOR.inkSoft, marginBottom: 6 } }, e.date),
            React.createElement(Row, { label: "Stress", value: `${e.stress}/10` }),
            e.ate && React.createElement(Row, { label: "Ate", value: e.ate }),
            e.sleep && React.createElement(Row, { label: "Slept", value: e.sleep }),
            e.emotion && React.createElement(Row, { label: "Emotion", value: e.emotion }),
            e.need && React.createElement(Row, { label: "Need", value: e.need })))),
        entries.length > 0 && (React.createElement("div", { style: { textAlign: "center", marginTop: 18 } },
            React.createElement(GhostLink, { onClick: onClear, color: COLOR.roseDeep }, "Clear timeline")))));
}
function Row({ label, value }) {
    return (React.createElement("div", { style: { display: "flex", justifyContent: "space-between", fontFamily: FONT_BODY, fontSize: 14, color: COLOR.ink, padding: "2px 0" } },
        React.createElement("span", { style: { color: COLOR.inkSoft } }, label),
        React.createElement("span", { style: { fontWeight: 600 } }, value)));
}
function SettingsScreen({ yourName, setYourName, trustedName, setTrustedName, secondName, setSecondName, country, setCountry, onBack, onClearAll }) {
    const inputStyle = {
        width: "100%",
        borderRadius: 14,
        border: `1.5px solid ${COLOR.line}`,
        padding: "12px 14px",
        fontFamily: FONT_BODY,
        fontSize: 15,
        marginBottom: 20,
        backgroundColor: COLOR.card,
        color: COLOR.ink,
    };
    const countries = [
        { code: "AU", label: "🇦🇺 Australia" },
        { code: "US", label: "🇺🇸 United States" },
        { code: "UK", label: "🇬🇧 United Kingdom" },
        { code: "INT", label: "🌍 Somewhere else" },
    ];
    return (React.createElement("div", { className: "qr-screen" },
        React.createElement(TopBar, { onBack: onBack }),
        React.createElement("h2", { style: { fontFamily: FONT_DISPLAY, fontWeight: 500, fontSize: 22, color: COLOR.ink, margin: "8px 0 16px" } }, "Settings"),
        React.createElement(Label, null, "Your name"),
        React.createElement("input", { value: yourName, onChange: (e) => setYourName(e.target.value), placeholder: "Your name", style: inputStyle }),
        React.createElement(Label, null, "Your main trusted person"),
        React.createElement("input", { value: trustedName, onChange: (e) => setTrustedName(e.target.value), placeholder: "Their name", style: inputStyle }),
        React.createElement(Label, null, "Someone else you trust (optional)"),
        React.createElement("input", { value: secondName, onChange: (e) => setSecondName(e.target.value), placeholder: "Another name \u2014 a friend, family, anyone", style: inputStyle }),
        React.createElement("p", { style: { fontFamily: FONT_BODY, fontSize: 12.5, color: COLOR.inkSoft, marginTop: -8, marginBottom: 20, lineHeight: 1.5 } }, "When this is set, the app will ask which of them you'd like to reach out to."),
        React.createElement(Label, null, "Your country (for crisis resources)"),
        React.createElement("div", { style: { display: "flex", flexDirection: "column", gap: 8, marginBottom: 20 } }, countries.map((c) => (React.createElement("button", { key: c.code, onClick: () => setCountry(c.code), className: "qr-btn", style: { textAlign: "left", padding: "11px 14px", borderRadius: 13, border: `1.5px solid ${country === c.code ? COLOR.moss : COLOR.line}`, backgroundColor: country === c.code ? COLOR.moss : COLOR.card, color: country === c.code ? "#fff" : COLOR.ink, fontFamily: FONT_BODY, fontSize: 14, fontWeight: 500, cursor: "pointer" } }, c.label)))),
        React.createElement("p", { style: { fontFamily: FONT_BODY, fontSize: 13, color: COLOR.inkSoft, marginBottom: 22, lineHeight: 1.5 } }, "Your check-ins are saved privately on this device only. This app doesn't replace talking to people you trust \u2014 it just helps you get clearer first."),
        React.createElement(GhostLink, { onClick: onClearAll, color: COLOR.roseDeep }, "Clear all saved data")));
}
function AnchorsScreen({ onBack }) {
    return (React.createElement("div", { className: "qr-screen" },
        React.createElement(TopBar, { onBack: onBack }),
        React.createElement("h2", { style: { fontFamily: FONT_DISPLAY, fontWeight: 500, fontSize: 22, color: COLOR.ink, margin: "8px 0 4px" } }, "Fixed points to come back to"),
        React.createElement("p", { style: { fontFamily: FONT_BODY, color: COLOR.inkSoft, fontSize: 14, marginBottom: 18, lineHeight: 1.5 } }, "When your thoughts drift toward fear, come back to what has consistently been true."),
        React.createElement("div", null, ANCHORS.map((a, i) => (React.createElement("div", { key: i, style: {
                backgroundColor: COLOR.card,
                border: `1px solid ${COLOR.line}`,
                borderLeft: `3px solid ${COLOR.rose}`,
                borderRadius: 16,
                padding: "15px 17px",
                marginBottom: 10,
                fontFamily: FONT_DISPLAY,
                fontSize: 16.5,
                lineHeight: 1.5,
                color: COLOR.ink,
                display: "flex",
                gap: 11,
            } },
            React.createElement("span", { style: { color: COLOR.roseDeep, flexShrink: 0 } }, "\u2764\uFE0F"),
            React.createElement("span", { style: { fontStyle: "italic" } }, a))))),
        React.createElement("div", { style: {
                marginTop: 18,
                backgroundColor: COLOR.dawnSoft + "66",
                border: `1px solid ${COLOR.dawn}`,
                borderRadius: 16,
                padding: "16px 18px",
            } },
            React.createElement("p", { style: { fontFamily: FONT_BODY, fontSize: 14.5, color: COLOR.ink, margin: 0, lineHeight: 1.55 } }, "If you're worried about hurting someone by saying you're overwhelmed, remember: being honest is an act of trust."),
            React.createElement("p", { style: { fontFamily: FONT_BODY, fontSize: 13, color: COLOR.inkSoft, margin: "8px 0 0", lineHeight: 1.5 } }, "If the other person doesn't know how you're feeling, hiding it is a false economy."))));
}
function MyAffirmationsScreen({ affirmations, setAffirmations, onBack }) {
    const [editing, setEditing] = useState(null);
    const [draft, setDraft] = useState("");
    function startEdit(i) { setEditing(i); setDraft(affirmations[i]); }
    function startNew() { setEditing("new"); setDraft(""); }
    function commit() {
        const t = draft.trim();
        if (!t) {
            cancel();
            return;
        }
        if (editing === "new")
            setAffirmations([...affirmations, t]);
        else {
            const n = [...affirmations];
            n[editing] = t;
            setAffirmations(n);
        }
        cancel();
    }
    function cancel() { setEditing(null); setDraft(""); }
    function remove(i) { setAffirmations(affirmations.filter((_, idx) => idx !== i)); }
    return (React.createElement("div", { className: "qr-screen" },
        React.createElement(TopBar, { onBack: onBack }),
        React.createElement("h2", { style: { fontFamily: FONT_DISPLAY, fontWeight: 500, fontSize: 22, color: COLOR.ink, margin: "8px 0 4px" } }, "My own words"),
        React.createElement("p", { style: { fontFamily: FONT_BODY, color: COLOR.inkSoft, fontSize: 14, marginBottom: 18, lineHeight: 1.5 } }, "Things you've already said out loud. Add them here \u2014 proof you can say them again."),
        affirmations.length === 0 && editing !== "new" && (React.createElement("div", { style: { backgroundColor: COLOR.card, border: `1.5px dashed ${COLOR.line}`, borderRadius: 16, padding: "20px 18px", marginBottom: 14, textAlign: "center" } },
            React.createElement("p", { style: { fontFamily: FONT_BODY, fontSize: 14, color: COLOR.inkSoft, margin: 0, lineHeight: 1.6 } }, "Nothing here yet. Add something you've said \u2014 even something small. \"I'm struggling.\" counts."))),
        React.createElement("div", null, affirmations.map((a, i) => (React.createElement("div", { key: i, style: { backgroundColor: COLOR.card, border: `1px solid ${COLOR.line}`, borderLeft: `3px solid ${COLOR.moss}`, borderRadius: 16, padding: "14px 16px", marginBottom: 9, display: "flex", alignItems: "flex-start", gap: 10 } }, editing === i ? (React.createElement("div", { style: { flex: 1 } },
            React.createElement("textarea", { autoFocus: true, value: draft, onChange: (e) => setDraft(e.target.value), rows: 2, style: { width: "100%", borderRadius: 10, border: `1.5px solid ${COLOR.moss}`, padding: "8px 10px", fontFamily: FONT_DISPLAY, fontSize: 15, color: COLOR.ink, resize: "none", backgroundColor: COLOR.mist } }),
            React.createElement("div", { style: { display: "flex", gap: 8, marginTop: 6 } },
                React.createElement("button", { onClick: commit, className: "qr-btn", style: { flex: 1, background: COLOR.moss, color: "#fff", border: "none", borderRadius: 10, padding: "8px", fontFamily: FONT_BODY, fontSize: 13, fontWeight: 600, cursor: "pointer" } }, "Save"),
                React.createElement("button", { onClick: cancel, className: "qr-btn", style: { flex: 1, background: "none", border: `1px solid ${COLOR.line}`, borderRadius: 10, padding: "8px", fontFamily: FONT_BODY, fontSize: 13, color: COLOR.inkSoft, cursor: "pointer" } }, "Cancel")))) : (React.createElement(React.Fragment, null,
            React.createElement("span", { style: { color: COLOR.mossDeep, flexShrink: 0 } }, "\uD83C\uDF31"),
            React.createElement("p", { style: { fontFamily: FONT_DISPLAY, fontStyle: "italic", fontSize: 16, color: COLOR.ink, margin: 0, lineHeight: 1.5, flex: 1 } }, a),
            React.createElement("div", { style: { display: "flex", gap: 4, flexShrink: 0 } },
                React.createElement("button", { onClick: () => startEdit(i), style: { background: "none", border: "none", cursor: "pointer", color: COLOR.inkSoft, fontSize: 13, padding: "2px 5px", fontFamily: FONT_BODY } }, "edit"),
                React.createElement("button", { onClick: () => remove(i), style: { background: "none", border: "none", cursor: "pointer", color: COLOR.roseDeep, fontSize: 13, padding: "2px 5px", fontFamily: FONT_BODY } }, "\u2715")))))))),
        editing === "new" ? (React.createElement("div", { style: { marginTop: 8, backgroundColor: COLOR.card, border: `1.5px solid ${COLOR.moss}`, borderRadius: 16, padding: "14px 16px" } },
            React.createElement("textarea", { autoFocus: true, value: draft, onChange: (e) => setDraft(e.target.value), placeholder: "Something you've already said\u2026", rows: 2, style: { width: "100%", border: "none", outline: "none", fontFamily: FONT_DISPLAY, fontSize: 15, color: COLOR.ink, resize: "none", backgroundColor: "transparent" } }),
            React.createElement("div", { style: { display: "flex", gap: 8, marginTop: 6 } },
                React.createElement("button", { onClick: commit, className: "qr-btn", style: { flex: 1, background: COLOR.moss, color: "#fff", border: "none", borderRadius: 10, padding: "9px", fontFamily: FONT_BODY, fontSize: 13, fontWeight: 600, cursor: "pointer" } }, "Add"),
                React.createElement("button", { onClick: cancel, className: "qr-btn", style: { flex: 1, background: "none", border: `1px solid ${COLOR.line}`, borderRadius: 10, padding: "9px", fontFamily: FONT_BODY, fontSize: 13, color: COLOR.inkSoft, cursor: "pointer" } }, "Cancel")))) : (React.createElement("button", { onClick: startNew, className: "qr-btn", style: { width: "100%", marginTop: 8, background: "none", border: `1.5px dashed ${COLOR.moss}`, borderRadius: 16, padding: "13px 16px", fontFamily: FONT_BODY, fontSize: 14, color: COLOR.mossDeep, cursor: "pointer", textAlign: "center" } }, "+ Add something you've said")),
        React.createElement("div", { style: { marginTop: 20, backgroundColor: COLOR.dawnSoft + "66", border: `1px solid ${COLOR.dawn}`, borderRadius: 16, padding: "16px 18px" } },
            React.createElement("p", { style: { fontFamily: FONT_BODY, fontSize: 14, color: COLOR.ink, margin: 0, lineHeight: 1.55 } }, "Saying it once didn't break anything. It doesn't have to be the last time."))));
}
function AnalogiesScreen({ onBack }) {
    return (React.createElement("div", { className: "qr-screen" },
        React.createElement(TopBar, { onBack: onBack }),
        React.createElement("h2", { style: { fontFamily: FONT_DISPLAY, fontWeight: 500, fontSize: 22, color: COLOR.ink, margin: "8px 0 4px" } }, "Something to hold onto"),
        React.createElement("p", { style: { fontFamily: FONT_BODY, color: COLOR.inkSoft, fontSize: 14, marginBottom: 18 } }, "Read slowly. No need to do anything with these."),
        React.createElement("div", null, ANALOGIES.map((a, i) => (React.createElement("div", { key: i, style: {
                backgroundColor: COLOR.card,
                border: `1px solid ${COLOR.line}`,
                borderRadius: 18,
                padding: "16px 18px",
                marginBottom: 11,
            } },
            React.createElement("p", { style: {
                    fontFamily: FONT_DISPLAY,
                    fontWeight: 600,
                    fontSize: 15,
                    color: COLOR.mossDeep,
                    margin: "0 0 6px",
                    letterSpacing: 0.2,
                } }, a.title),
            React.createElement("p", { style: { fontFamily: FONT_DISPLAY, fontSize: 16.5, fontStyle: "italic", color: COLOR.ink, margin: 0, lineHeight: 1.55 } }, a.line)))))));
}
function ReflectionsScreen({ onBack }) {
    const accents = [COLOR.roseDeep, COLOR.moss, COLOR.inkSoft, COLOR.rose, COLOR.mossDeep];
    return (React.createElement("div", { className: "qr-screen" },
        React.createElement(TopBar, { onBack: onBack }),
        React.createElement("h2", { style: { fontFamily: FONT_DISPLAY, fontWeight: 500, fontSize: 22, color: COLOR.ink, margin: "8px 0 4px" } }, "Gentle reminders"),
        React.createElement("p", { style: { fontFamily: FONT_BODY, color: COLOR.inkSoft, fontSize: 14, marginBottom: 18 } }, "Read whichever one fits today. No need to take in all of them."),
        React.createElement("div", null, REFLECTIONS.map((r, ri) => {
            const accent = accents[ri % accents.length];
            return (React.createElement("div", { key: r.title, style: {
                    backgroundColor: COLOR.card,
                    border: `1px solid ${COLOR.line}`,
                    borderRadius: 18,
                    padding: "18px 18px 14px",
                    marginBottom: 12,
                } },
                React.createElement("p", { style: {
                        fontFamily: FONT_DISPLAY,
                        fontWeight: 600,
                        fontSize: 16,
                        color: accent,
                        margin: "0 0 12px",
                        display: "flex",
                        alignItems: "center",
                        gap: 9,
                    } },
                    React.createElement("span", { style: { fontSize: 18 } }, r.icon),
                    r.title),
                r.lines.map((line, li) => (React.createElement("p", { key: li, style: {
                        fontFamily: FONT_DISPLAY,
                        fontSize: 15.5,
                        fontStyle: "italic",
                        lineHeight: 1.55,
                        color: COLOR.ink,
                        margin: 0,
                        padding: "9px 0",
                        borderTop: li === 0 ? "none" : `1px solid ${COLOR.line}`,
                    } }, line)))));
        }))));
}
function SharedQuotesScreen({ sharedQuotes, setSharedQuotes, trustedName, onBack }) {
    const them = (trustedName === null || trustedName === void 0 ? void 0 : trustedName.trim()) || "your person";
    const [editingGroup, setEditingGroup] = useState(null);
    const [editingLine, setEditingLine] = useState(null);
    const [draft, setDraft] = useState("");
    function startNew(gi) { setEditingGroup(gi); setEditingLine("new"); setDraft(""); }
    function startEdit(gi, li) { setEditingGroup(gi); setEditingLine(li); setDraft(sharedQuotes[gi].lines[li]); }
    function commit() {
        const t = draft.trim();
        if (!t) {
            cancel();
            return;
        }
        const next = sharedQuotes.map((g, gi) => {
            if (gi !== editingGroup)
                return g;
            const lines = editingLine === "new" ? [...g.lines, t] : g.lines.map((l, li) => li === editingLine ? t : l);
            return Object.assign(Object.assign({}, g), { lines });
        });
        setSharedQuotes(next);
        cancel();
    }
    function removeLine(gi, li) {
        setSharedQuotes(sharedQuotes.map((g, i) => i !== gi ? g : Object.assign(Object.assign({}, g), { lines: g.lines.filter((_, idx) => idx !== li) })));
    }
    function cancel() { setEditingGroup(null); setEditingLine(null); setDraft(""); }
    const totalLines = sharedQuotes.reduce((s, g) => s + g.lines.length, 0);
    return (React.createElement("div", { className: "qr-screen" },
        React.createElement(TopBar, { onBack: onBack }),
        React.createElement("h2", { style: { fontFamily: FONT_DISPLAY, fontWeight: 500, fontSize: 22, color: COLOR.ink, margin: "8px 0 4px" } },
            "Words from ",
            them),
        React.createElement("p", { style: { fontFamily: FONT_BODY, color: COLOR.inkSoft, fontSize: 14, marginBottom: 18, lineHeight: 1.5 } },
            "Real things ",
            them,
            " has said. Tap + under any group to add a quote. Come back here when your brain is being unkind."),
        totalLines === 0 && (React.createElement("div", { style: { backgroundColor: COLOR.card, border: `1.5px dashed ${COLOR.line}`, borderRadius: 16, padding: "18px", marginBottom: 14, textAlign: "center" } },
            React.createElement("p", { style: { fontFamily: FONT_BODY, fontSize: 14, color: COLOR.inkSoft, margin: 0, lineHeight: 1.6 } },
                "Nothing here yet. Add things ",
                them,
                " has actually said \u2014 tap + under any group."))),
        React.createElement("div", null, sharedQuotes.map((group, gi) => (React.createElement("div", { key: gi, style: { backgroundColor: COLOR.card, border: `1px solid ${COLOR.line}`, borderLeft: `3px solid ${COLOR.rose}`, borderRadius: 18, padding: "16px 16px 12px", marginBottom: 12 } },
            React.createElement("p", { style: { fontFamily: FONT_DISPLAY, fontWeight: 600, fontSize: 15, color: COLOR.roseDeep, margin: "0 0 10px", display: "flex", alignItems: "center", gap: 8 } },
                React.createElement("span", { style: { fontSize: 16 } }, group.icon),
                group.title),
            group.lines.map((line, li) => (React.createElement("div", { key: li }, editingGroup === gi && editingLine === li ? (React.createElement("div", { style: { marginBottom: 8 } },
                React.createElement("textarea", { autoFocus: true, value: draft, onChange: (e) => setDraft(e.target.value), rows: 2, style: { width: "100%", borderRadius: 10, border: `1.5px solid ${COLOR.rose}`, padding: "8px 10px", fontFamily: FONT_DISPLAY, fontSize: 15, color: COLOR.ink, resize: "none", backgroundColor: COLOR.mist } }),
                React.createElement("div", { style: { display: "flex", gap: 8, marginTop: 5 } },
                    React.createElement("button", { onClick: commit, className: "qr-btn", style: { flex: 1, background: COLOR.rose, color: "#fff", border: "none", borderRadius: 10, padding: "7px", fontFamily: FONT_BODY, fontSize: 13, fontWeight: 600, cursor: "pointer" } }, "Save"),
                    React.createElement("button", { onClick: cancel, className: "qr-btn", style: { flex: 1, background: "none", border: `1px solid ${COLOR.line}`, borderRadius: 10, padding: "7px", fontFamily: FONT_BODY, fontSize: 13, color: COLOR.inkSoft, cursor: "pointer" } }, "Cancel")))) : (React.createElement("div", { style: { display: "flex", alignItems: "flex-start", padding: "7px 0", borderTop: li === 0 ? "none" : `1px solid ${COLOR.line}` } },
                React.createElement("p", { style: { fontFamily: FONT_DISPLAY, fontStyle: "italic", fontSize: 15.5, color: COLOR.ink, margin: 0, lineHeight: 1.5, flex: 1 } },
                    "\"",
                    line,
                    "\""),
                React.createElement("div", { style: { display: "flex", gap: 2, flexShrink: 0, marginLeft: 8 } },
                    React.createElement("button", { onClick: () => startEdit(gi, li), style: { background: "none", border: "none", cursor: "pointer", color: COLOR.inkSoft, fontSize: 12, padding: "2px 4px", fontFamily: FONT_BODY } }, "edit"),
                    React.createElement("button", { onClick: () => removeLine(gi, li), style: { background: "none", border: "none", cursor: "pointer", color: COLOR.roseDeep, fontSize: 12, padding: "2px 4px", fontFamily: FONT_BODY } }, "x"))))))),
            editingGroup === gi && editingLine === "new" ? (React.createElement("div", { style: { marginTop: 8 } },
                React.createElement("textarea", { autoFocus: true, value: draft, onChange: (e) => setDraft(e.target.value), placeholder: `Something ${them} said...`, rows: 2, style: { width: "100%", border: "none", borderTop: `1px solid ${COLOR.line}`, outline: "none", fontFamily: FONT_DISPLAY, fontSize: 15, color: COLOR.ink, resize: "none", backgroundColor: "transparent", paddingTop: 8 } }),
                React.createElement("div", { style: { display: "flex", gap: 8, marginTop: 5 } },
                    React.createElement("button", { onClick: commit, className: "qr-btn", style: { flex: 1, background: COLOR.rose, color: "#fff", border: "none", borderRadius: 10, padding: "7px", fontFamily: FONT_BODY, fontSize: 13, fontWeight: 600, cursor: "pointer" } }, "Add"),
                    React.createElement("button", { onClick: cancel, className: "qr-btn", style: { flex: 1, background: "none", border: `1px solid ${COLOR.line}`, borderRadius: 10, padding: "7px", fontFamily: FONT_BODY, fontSize: 13, color: COLOR.inkSoft, cursor: "pointer" } }, "Cancel")))) : (React.createElement("button", { onClick: () => startNew(gi), style: { marginTop: group.lines.length > 0 ? 10 : 0, background: "none", border: "none", color: COLOR.roseDeep, fontFamily: FONT_BODY, fontSize: 13, cursor: "pointer", padding: "4px 0" } }, "+ add a quote"))))))));
}
/* ---------- Calm My Brain: guided exercises ---------- */
function BreathingCircle({ label, scale, seconds }) {
    return (React.createElement("div", { style: { display: "flex", justifyContent: "center", margin: "10px 0 18px" } },
        React.createElement("div", { style: {
                width: 150,
                height: 150,
                borderRadius: "50%",
                backgroundColor: COLOR.moss + "22",
                border: `2px solid ${COLOR.moss}`,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                transform: `scale(${scale})`,
                transition: `transform ${seconds}s ease-in-out`,
            } },
            React.createElement("span", { style: { fontFamily: FONT_BODY, fontSize: 15, fontWeight: 600, color: COLOR.mossDeep, textAlign: "center", padding: "0 12px" } }, label))));
}
const BOX_STEPS = [
    { label: "Breathe in", seconds: 4, scale: 1.18 },
    { label: "Hold", seconds: 4, scale: 1.18 },
    { label: "Breathe out", seconds: 4, scale: 0.82 },
    { label: "Hold", seconds: 4, scale: 0.82 },
];
function BoxBreathingScreen({ onBack }) {
    const [i, setI] = useState(0);
    useEffect(() => {
        const step = BOX_STEPS[i];
        const t = setTimeout(() => setI((n) => (n + 1) % BOX_STEPS.length), step.seconds * 1000);
        return () => clearTimeout(t);
    }, [i]);
    const step = BOX_STEPS[i];
    return (React.createElement("div", { className: "qr-screen" },
        React.createElement(TopBar, { onBack: onBack }),
        React.createElement("h2", { style: { fontFamily: FONT_DISPLAY, fontWeight: 500, fontSize: 22, color: COLOR.ink, margin: "8px 0 4px" } }, "Box breathing"),
        React.createElement("p", { style: { fontFamily: FONT_BODY, color: COLOR.inkSoft, fontSize: 14, marginBottom: 6 } }, "In for four, hold for four, out for four, hold for four. Follow the circle."),
        React.createElement(BreathingCircle, { label: step.label, scale: step.scale, seconds: step.seconds }),
        React.createElement("p", { style: { textAlign: "center", fontFamily: FONT_MONO, fontSize: 12, color: COLOR.inkSoft, marginBottom: 22 } },
            step.label,
            " \u00B7 ",
            step.seconds,
            "s"),
        React.createElement(PrimaryButton, { onClick: onBack, color: COLOR.mossDeep }, "I feel a bit steadier")));
}
function JustBreatheScreen({ onBack }) {
    const [phase, setPhase] = useState("in");
    useEffect(() => {
        let t1, t2, mounted = true;
        function loop() {
            setPhase("in");
            t1 = setTimeout(() => {
                if (!mounted)
                    return;
                setPhase("out");
                t2 = setTimeout(loop, 6000);
            }, 4000);
        }
        loop();
        return () => { mounted = false; clearTimeout(t1); clearTimeout(t2); };
    }, []);
    return (React.createElement("div", { className: "qr-screen" },
        React.createElement(TopBar, { onBack: onBack }),
        React.createElement("h2", { style: { fontFamily: FONT_DISPLAY, fontWeight: 500, fontSize: 22, color: COLOR.ink, margin: "8px 0 4px" } }, "Just breathe with me"),
        React.createElement("p", { style: { fontFamily: FONT_BODY, color: COLOR.inkSoft, fontSize: 14, marginBottom: 6 } }, "Nothing to count. In as the circle grows, out as it settles."),
        React.createElement(BreathingCircle, { label: phase === "in" ? "Breathe in…" : "Breathe out…", scale: phase === "in" ? 1.18 : 0.82, seconds: phase === "in" ? 4 : 6 }),
        React.createElement("div", { style: { height: 18 } }),
        React.createElement(PrimaryButton, { onClick: onBack, color: COLOR.mossDeep }, "That's enough for now")));
}
const GROUND_STEPS = [
    { n: 5, sense: "things you can see", hint: "Look around slowly. Name them in your head." },
    { n: 4, sense: "things you can feel", hint: "Your feet, your chair, fabric, anything touching your skin." },
    { n: 3, sense: "things you can hear", hint: "Near or far. The quiet ones count too." },
    { n: 2, sense: "things you can smell", hint: "Or two smells you like, if you can't find any now." },
    { n: 1, sense: "thing you can taste", hint: "Or one slow, kind thing you can say to yourself." },
];
function GroundingScreen({ onBack }) {
    const [step, setStep] = useState(0);
    const cur = GROUND_STEPS[step];
    const last = step === GROUND_STEPS.length - 1;
    return (React.createElement("div", { className: "qr-screen" },
        React.createElement(TopBar, { onBack: onBack }),
        React.createElement("h2", { style: { fontFamily: FONT_DISPLAY, fontWeight: 500, fontSize: 22, color: COLOR.ink, margin: "8px 0 4px" } }, "5-4-3-2-1"),
        React.createElement("p", { style: { fontFamily: FONT_BODY, color: COLOR.inkSoft, fontSize: 14, marginBottom: 20 } }, "Come back into the room, one sense at a time."),
        React.createElement("div", { style: { backgroundColor: COLOR.card, border: `1px solid ${COLOR.line}`, borderRadius: 20, padding: "28px 22px", textAlign: "center", marginBottom: 18 } },
            React.createElement("div", { style: { fontFamily: FONT_DISPLAY, fontWeight: 600, fontSize: 52, color: COLOR.moss, lineHeight: 1 } }, cur.n),
            React.createElement("p", { style: { fontFamily: FONT_DISPLAY, fontSize: 19, color: COLOR.ink, margin: "10px 0 8px" } }, cur.sense),
            React.createElement("p", { style: { fontFamily: FONT_BODY, fontSize: 13.5, color: COLOR.inkSoft, margin: 0, lineHeight: 1.5 } }, cur.hint)),
        React.createElement("div", { style: { display: "flex", justifyContent: "center", gap: 6, marginBottom: 18 } }, GROUND_STEPS.map((_, i) => (React.createElement("div", { key: i, style: { width: 8, height: 8, borderRadius: "50%", backgroundColor: i <= step ? COLOR.moss : COLOR.line } })))),
        last ? (React.createElement(PrimaryButton, { onClick: onBack, color: COLOR.mossDeep }, "Done \u2014 I'm here")) : (React.createElement(PrimaryButton, { onClick: () => setStep((s) => s + 1) }, "Next"))));
}
const PMR_STEPS = [
    "Hands — clench your fists tight for a few seconds… then let them fall open.",
    "Arms — tense your arms toward your shoulders… then let them drop.",
    "Shoulders — lift them up toward your ears… then let them sink down.",
    "Face — scrunch everything tight… then let it all soften.",
    "Stomach — tighten your middle… then let your breath out and release.",
    "Legs — press your feet into the floor… then let them go loose.",
    "Whole body — one more gentle squeeze everywhere… and let it all melt.",
];
function PMRScreen({ onBack }) {
    const [step, setStep] = useState(0);
    const last = step === PMR_STEPS.length - 1;
    return (React.createElement("div", { className: "qr-screen" },
        React.createElement(TopBar, { onBack: onBack }),
        React.createElement("h2", { style: { fontFamily: FONT_DISPLAY, fontWeight: 500, fontSize: 22, color: COLOR.ink, margin: "8px 0 4px" } }, "Letting go, bit by bit"),
        React.createElement("p", { style: { fontFamily: FONT_BODY, color: COLOR.inkSoft, fontSize: 14, marginBottom: 20 } }, "Tense gently, then release. Work down from your hands to your feet."),
        React.createElement("div", { style: { backgroundColor: COLOR.card, border: `1px solid ${COLOR.line}`, borderRadius: 20, padding: "26px 22px", marginBottom: 18, minHeight: 120, display: "flex", alignItems: "center" } },
            React.createElement("p", { style: { fontFamily: FONT_DISPLAY, fontSize: 18, color: COLOR.ink, margin: 0, lineHeight: 1.55 } }, PMR_STEPS[step])),
        React.createElement("p", { style: { textAlign: "center", fontFamily: FONT_MONO, fontSize: 11, color: COLOR.inkSoft, marginBottom: 18 } },
            step + 1,
            " of ",
            PMR_STEPS.length),
        last ? (React.createElement(PrimaryButton, { onClick: onBack, color: COLOR.mossDeep }, "Done")) : (React.createElement(PrimaryButton, { onClick: () => setStep((s) => s + 1) }, "Next"))));
}
function CalmHubScreen({ onBack, onPick }) {
    const items = [
        { key: "breathe", icon: "🫁", title: "Just breathe with me", desc: "A calm circle to follow. No counting." },
        { key: "box", icon: "🔲", title: "Box breathing", desc: "In four, hold four, out four, hold four." },
        { key: "ground", icon: "👁️", title: "5-4-3-2-1 grounding", desc: "Come back into the room through your senses." },
        { key: "pmr", icon: "🌊", title: "Letting go, bit by bit", desc: "Tense and release, from hands to feet." },
    ];
    return (React.createElement("div", { className: "qr-screen" },
        React.createElement(TopBar, { onBack: onBack }),
        React.createElement("h2", { style: { fontFamily: FONT_DISPLAY, fontWeight: 500, fontSize: 22, color: COLOR.ink, margin: "8px 0 4px" } }, "Calm my brain"),
        React.createElement("p", { style: { fontFamily: FONT_BODY, color: COLOR.inkSoft, fontSize: 14, marginBottom: 18 } }, "Pick whatever sounds bearable right now. You can stop any time."),
        React.createElement("div", null, items.map((it) => (React.createElement("button", { key: it.key, onClick: () => onPick(it.key), className: "qr-btn", style: {
                width: "100%",
                textAlign: "left",
                display: "flex",
                alignItems: "center",
                gap: 14,
                backgroundColor: COLOR.card,
                border: `1px solid ${COLOR.line}`,
                borderRadius: 18,
                padding: "16px 18px",
                marginBottom: 11,
                cursor: "pointer",
            } },
            React.createElement("span", { style: { fontSize: 24 } }, it.icon),
            React.createElement("span", null,
                React.createElement("span", { style: { display: "block", fontFamily: FONT_DISPLAY, fontWeight: 600, fontSize: 16.5, color: COLOR.ink } }, it.title),
                React.createElement("span", { style: { display: "block", fontFamily: FONT_BODY, fontSize: 13, color: COLOR.inkSoft, marginTop: 2 } }, it.desc))))))));
}
/* ---------- If I Can't Find the Words: instant one-tap messages ---------- */
const QUICK_MESSAGES = [
    "I'm overwhelmed.",
    "My brain is full.",
    "I'm trying.",
    "I'm not pulling away.",
    "I love you.",
    "I need quiet.",
    "I miss you.",
    "I'm scared.",
    "I don't know how to explain.",
    "Can we talk later?",
    "Can you stay with me?",
    "Nothing has changed.",
    "I'm okay, just quiet today.",
];
function QuickWordsScreen({ trustedName, onBack }) {
    const [copied, setCopied] = useState(null);
    const name = (trustedName === null || trustedName === void 0 ? void 0 : trustedName.trim()) ? trustedName.trim() : "them";
    function copy(text) {
        var _a;
        (_a = navigator.clipboard) === null || _a === void 0 ? void 0 : _a.writeText(text).then(() => {
            setCopied(text);
            setTimeout(() => setCopied(null), 1600);
        });
    }
    return (React.createElement("div", { className: "qr-screen" },
        React.createElement(TopBar, { onBack: onBack }),
        React.createElement("h2", { style: { fontFamily: FONT_DISPLAY, fontWeight: 500, fontSize: 22, color: COLOR.ink, margin: "8px 0 4px" } }, "If you can't find the words"),
        React.createElement("p", { style: { fontFamily: FONT_BODY, color: COLOR.inkSoft, fontSize: 14, marginBottom: 18, lineHeight: 1.5 } },
            "Tap one to copy it, then send it to ",
            name,
            ". Sending something small still counts."),
        React.createElement("div", null, QUICK_MESSAGES.map((m) => {
            const isCopied = copied === m;
            return (React.createElement("button", { key: m, onClick: () => copy(m), className: "qr-btn", style: {
                    width: "100%",
                    textAlign: "left",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 12,
                    backgroundColor: isCopied ? COLOR.rose : COLOR.card,
                    color: isCopied ? "#fff" : COLOR.ink,
                    border: `1.5px solid ${isCopied ? COLOR.rose : COLOR.line}`,
                    borderRadius: 16,
                    padding: "15px 17px",
                    marginBottom: 10,
                    fontFamily: FONT_DISPLAY,
                    fontSize: 16.5,
                    cursor: "pointer",
                } },
                React.createElement("span", null,
                    "\u201C",
                    m,
                    "\u201D"),
                React.createElement("span", { style: { flexShrink: 0, opacity: 0.85 } }, isCopied ? React.createElement(Check, { size: 17 }) : React.createElement(Copy, { size: 16 }))));
        })),
        React.createElement("p", { style: { fontFamily: FONT_BODY, fontSize: 12.5, color: COLOR.inkSoft, marginTop: 6, textAlign: "center" } }, copied ? "Copied — paste it wherever you talk." : "Tap any line to copy it.")));
}
/* ---------- Brain Translator ---------- */
function nextIndex(current, length) {
    if (length <= 1)
        return 0;
    let n = current;
    while (n === current)
        n = Math.floor(Math.random() * length);
    return n;
}
function BrainTranslatorScreen({ onBack }) {
    const [picked, setPicked] = useState(null);
    if (picked === null) {
        return (React.createElement("div", { className: "qr-screen" },
            React.createElement(TopBar, { onBack: onBack }),
            React.createElement("h2", { style: { fontFamily: FONT_DISPLAY, fontWeight: 500, fontSize: 22, color: COLOR.ink, margin: "8px 0 4px" } }, "What is your brain saying?"),
            React.createElement("p", { style: { fontFamily: FONT_BODY, color: COLOR.inkSoft, fontSize: 14, marginBottom: 18, lineHeight: 1.5 } }, "Tap whatever's closest to the harsh thing in your head. We'll say it back a kinder way."),
            React.createElement("div", null, BRAIN_TRANSLATIONS.map((t, i) => (React.createElement(Chip, { key: i, onClick: () => setPicked(i), selected: false },
                React.createElement("span", { style: { fontStyle: "italic" } },
                    "\u201C",
                    t.thought,
                    "\u201D")))))));
    }
    const t = BRAIN_TRANSLATIONS[picked];
    return (React.createElement("div", { className: "qr-screen" },
        React.createElement(TopBar, { onBack: () => setPicked(null) }),
        React.createElement("p", { style: { fontFamily: FONT_BODY, fontSize: 13, color: COLOR.inkSoft, margin: "8px 0 6px" } }, "Your brain said:"),
        React.createElement("div", { style: { backgroundColor: COLOR.mistDeep, borderRadius: 16, padding: "14px 16px", marginBottom: 18 } },
            React.createElement("p", { style: { fontFamily: FONT_DISPLAY, fontStyle: "italic", fontSize: 17, color: COLOR.inkSoft, margin: 0 } },
                "\u201C",
                t.thought,
                "\u201D")),
        React.createElement("p", { style: { fontFamily: FONT_BODY, fontSize: 13, color: COLOR.mossDeep, margin: "0 0 6px", fontWeight: 600 } }, "A truer way to hear it:"),
        React.createElement("div", { style: { backgroundColor: COLOR.card, border: `1px solid ${COLOR.line}`, borderLeft: `3px solid ${COLOR.moss}`, borderRadius: 16, padding: "18px 18px" } },
            React.createElement("p", { style: { fontFamily: FONT_DISPLAY, fontSize: 18, color: COLOR.ink, margin: 0, lineHeight: 1.55 } }, t.reframe)),
        React.createElement("div", { style: { marginTop: 22 } },
            React.createElement(PrimaryButton, { onClick: () => setPicked(null), color: COLOR.mossDeep }, "Translate something else"))));
}
/* ---------- What Your Person Would Say ---------- */
function LauraVoiceScreen({ trustedName, lauraVoice, setLauraVoice, onBack }) {
    const [groupIdx, setGroupIdx] = useState(null);
    const [lineIdx, setLineIdx] = useState(0);
    const [editing, setEditing] = useState(null); // {gi, li} or {gi, li:'new'} or {gi, li:'title'}
    const [draft, setDraft] = useState("");
    const speaker = (trustedName === null || trustedName === void 0 ? void 0 : trustedName.trim()) ? trustedName.trim() : "your person";

    function startEditLine(gi, li) { setEditing({gi, li}); setDraft(lauraVoice[gi].lines[li]); }
    function startNewLine(gi) { setEditing({gi, li: 'new'}); setDraft(""); }
    function startEditTitle(gi) { setEditing({gi, li: 'title'}); setDraft(lauraVoice[gi].title); }
    function commit() {
        const t = draft.trim(); if (!t) { cancelEdit(); return; }
        const next = lauraVoice.map((g, gi) => {
            if (gi !== editing.gi) return g;
            if (editing.li === 'title') return Object.assign(Object.assign({}, g), {title: t});
            if (editing.li === 'new') return Object.assign(Object.assign({}, g), {lines: [...g.lines, t]});
            return Object.assign(Object.assign({}, g), {lines: g.lines.map((l, li) => li === editing.li ? t : l)});
        });
        setLauraVoice(next); cancelEdit();
    }
    function removeLine(gi, li) {
        setLauraVoice(lauraVoice.map((g, i) => i !== gi ? g : Object.assign(Object.assign({}, g), {lines: g.lines.filter((_, idx) => idx !== li)})));
    }
    function cancelEdit() { setEditing(null); setDraft(""); }
    function restoreDefaults() {
        if (window.confirm("Restore all default content? Your edits will be lost.")) {
            setLauraVoice(LAURA_VOICE);
        }
    }

    // Group list view
    if (groupIdx === null) {
        return React.createElement("div", { className: "qr-screen" },
            React.createElement(TopBar, { onBack: onBack }),
            React.createElement("h2", { style: { fontFamily: FONT_DISPLAY, fontWeight: 500, fontSize: 22, color: COLOR.ink, margin: "8px 0 4px" } },
                "What ", speaker, " would say"),
            React.createElement("p", { style: { fontFamily: FONT_BODY, color: COLOR.inkSoft, fontSize: 14, marginBottom: 18 } },
                "Pick a feeling. Tap the pencil to edit any group or line."),
            React.createElement("div", null, lauraVoice.map((g, i) => (
                React.createElement("div", { key: g.key, style: { display: "flex", alignItems: "center", gap: 8, marginBottom: 10 } },
                    React.createElement("button", { onClick: () => { setGroupIdx(i); setLineIdx(Math.floor(Math.random() * g.lines.length)); }, className: "qr-btn",
                        style: { flex: 1, textAlign: "left", display: "flex", alignItems: "center", gap: 12, backgroundColor: COLOR.card, border: `1px solid ${COLOR.line}`, borderRadius: 16, padding: "15px 17px", fontFamily: FONT_DISPLAY, fontSize: 16, color: COLOR.ink, cursor: "pointer" } },
                        React.createElement("span", { style: { fontSize: 20 } }, g.icon),
                        g.title),
                    React.createElement("button", { onClick: () => { setGroupIdx(i); setEditing({gi: i, li: null}); }, style: { background: "none", border: "none", cursor: "pointer", color: COLOR.inkSoft, fontSize: 16, padding: "8px", flexShrink: 0 } }, "\u270F\uFE0F")
                )
            ))),
            React.createElement("div", { style: { textAlign: "center", marginTop: 16 } },
                React.createElement(GhostLink, { onClick: restoreDefaults, color: COLOR.inkSoft }, "Restore defaults")
            )
        );
    }

    const group = lauraVoice[groupIdx];

    // Edit mode for a group
    if (editing && editing.gi === groupIdx && editing.li === null) {
        return React.createElement("div", { className: "qr-screen" },
            React.createElement(TopBar, { onBack: () => { setGroupIdx(null); setEditing(null); } }),
            React.createElement("p", { style: { fontFamily: FONT_BODY, fontSize: 13, color: COLOR.roseDeep, margin: "8px 0 16px", fontWeight: 600 } },
                group.icon, " Editing: ", group.title),
            React.createElement("div", null,
                group.lines.map((line, li) => (
                    React.createElement("div", { key: li },
                        editing && editing.li === li
                        ? React.createElement("div", { style: { marginBottom: 8 } },
                            React.createElement("textarea", { autoFocus: true, value: draft, onChange: (e) => setDraft(e.target.value), rows: 2, style: { width: "100%", borderRadius: 10, border: `1.5px solid ${COLOR.rose}`, padding: "8px 10px", fontFamily: FONT_DISPLAY, fontSize: 15, color: COLOR.ink, resize: "none", backgroundColor: COLOR.mist } }),
                            React.createElement("div", { style: { display: "flex", gap: 8, marginTop: 5 } },
                                React.createElement("button", { onClick: commit, className: "qr-btn", style: { flex: 1, background: COLOR.rose, color: "#fff", border: "none", borderRadius: 10, padding: "8px", fontFamily: FONT_BODY, fontSize: 13, fontWeight: 600, cursor: "pointer" } }, "Save"),
                                React.createElement("button", { onClick: cancelEdit, className: "qr-btn", style: { flex: 1, background: "none", border: `1px solid ${COLOR.line}`, borderRadius: 10, padding: "8px", fontFamily: FONT_BODY, fontSize: 13, color: COLOR.inkSoft, cursor: "pointer" } }, "Cancel")))
                        : React.createElement("div", { style: { display: "flex", alignItems: "flex-start", padding: "10px 0", borderBottom: `1px solid ${COLOR.line}` } },
                            React.createElement("p", { style: { fontFamily: FONT_DISPLAY, fontStyle: "italic", fontSize: 15, color: COLOR.ink, margin: 0, lineHeight: 1.5, flex: 1 } }, "\u201C", line, "\u201D"),
                            React.createElement("div", { style: { display: "flex", gap: 2, flexShrink: 0, marginLeft: 8 } },
                                React.createElement("button", { onClick: () => startEditLine(groupIdx, li), style: { background: "none", border: "none", cursor: "pointer", color: COLOR.inkSoft, fontSize: 12, padding: "2px 5px", fontFamily: FONT_BODY } }, "edit"),
                                React.createElement("button", { onClick: () => removeLine(groupIdx, li), style: { background: "none", border: "none", cursor: "pointer", color: COLOR.roseDeep, fontSize: 12, padding: "2px 5px", fontFamily: FONT_BODY } }, "\u2715")))
                    )
                )),
                editing && editing.li === 'new'
                ? React.createElement("div", { style: { marginTop: 10 } },
                    React.createElement("textarea", { autoFocus: true, value: draft, onChange: (e) => setDraft(e.target.value), placeholder: "Add a new line\u2026", rows: 2, style: { width: "100%", borderRadius: 10, border: `1.5px solid ${COLOR.rose}`, padding: "8px 10px", fontFamily: FONT_DISPLAY, fontSize: 15, color: COLOR.ink, resize: "none", backgroundColor: COLOR.mist } }),
                    React.createElement("div", { style: { display: "flex", gap: 8, marginTop: 5 } },
                        React.createElement("button", { onClick: commit, className: "qr-btn", style: { flex: 1, background: COLOR.rose, color: "#fff", border: "none", borderRadius: 10, padding: "8px", fontFamily: FONT_BODY, fontSize: 13, fontWeight: 600, cursor: "pointer" } }, "Add"),
                        React.createElement("button", { onClick: cancelEdit, className: "qr-btn", style: { flex: 1, background: "none", border: `1px solid ${COLOR.line}`, borderRadius: 10, padding: "8px", fontFamily: FONT_BODY, fontSize: 13, color: COLOR.inkSoft, cursor: "pointer" } }, "Cancel")))
                : React.createElement("button", { onClick: () => startNewLine(groupIdx), style: { marginTop: 12, background: "none", border: `1.5px dashed ${COLOR.rose}`, borderRadius: 16, width: "100%", padding: "11px", fontFamily: FONT_BODY, fontSize: 14, color: COLOR.roseDeep, cursor: "pointer", textAlign: "center" } }, "+ add a line")
            ),
            React.createElement("div", { style: { marginTop: 20 } },
                React.createElement(PrimaryButton, { onClick: () => setEditing(null), color: COLOR.rose }, "Done editing")
            )
        );
    }

    // Display a random line from the group
    const line = group.lines[lineIdx] || "";
    return React.createElement("div", { className: "qr-screen" },
        React.createElement(TopBar, { onBack: () => setGroupIdx(null) }),
        React.createElement("p", { style: { fontFamily: FONT_BODY, fontSize: 13.5, color: COLOR.roseDeep, margin: "8px 0 16px", fontWeight: 600, display: "flex", alignItems: "center", gap: 8 } },
            React.createElement("span", { style: { fontSize: 17 } }, group.icon), " ", group.title),
        React.createElement("div", { style: { background: `linear-gradient(155deg, ${COLOR.rose}1f, ${COLOR.card})`, border: `1px solid ${COLOR.rose}55`, borderRadius: 22, padding: "34px 24px", minHeight: 150, display: "flex", alignItems: "center", justifyContent: "center", textAlign: "center" } },
            React.createElement("p", { style: { fontFamily: FONT_DISPLAY, fontSize: 21, fontStyle: "italic", color: COLOR.ink, margin: 0, lineHeight: 1.5 } },
                "\u201C", line, "\u201D")),
        React.createElement("p", { style: { textAlign: "right", fontFamily: FONT_DISPLAY, fontSize: 14, color: COLOR.inkSoft, margin: "10px 4px 0" } }, "\u2014 ", speaker),
        React.createElement("div", { style: { marginTop: 20 } },
            React.createElement(PrimaryButton, { onClick: () => setLineIdx((i) => nextIndex(i, group.lines.length)), color: COLOR.rose }, "Show me another one \u2764\uFE0F"),
            React.createElement("div", { style: { textAlign: "center", marginTop: 10 } },
                React.createElement(GhostLink, { onClick: () => setGroupIdx(null) }, "Pick a different feeling")))
    );
}
/* ---------- Pressure-lifting screens ---------- */
function YouDontHaveToScreen({ onBack }) {
    return (React.createElement("div", { className: "qr-screen" },
        React.createElement(TopBar, { onBack: onBack }),
        React.createElement("h2", { style: { fontFamily: FONT_DISPLAY, fontWeight: 500, fontSize: 23, color: COLOR.ink, margin: "8px 0 18px" } }, "You don't have to\u2026"),
        React.createElement("div", null, YOU_DONT_HAVE_TO.map((line, i) => (React.createElement("p", { key: i, style: {
                fontFamily: FONT_DISPLAY,
                fontSize: 19,
                color: COLOR.ink,
                lineHeight: 1.5,
                margin: 0,
                padding: "16px 0",
                borderBottom: i === YOU_DONT_HAVE_TO.length - 1 ? "none" : `1px solid ${COLOR.line}`,
            } },
            React.createElement("span", { style: { color: COLOR.moss, fontWeight: 600 } }, "You don't have to"),
            " ",
            line))))));
}
function AlreadyEnoughScreen({ onBack }) {
    return (React.createElement("div", { className: "qr-screen" },
        React.createElement(TopBar, { onBack: onBack }),
        React.createElement("h2", { style: { fontFamily: FONT_DISPLAY, fontWeight: 500, fontSize: 23, color: COLOR.ink, margin: "8px 0 18px" } }, "You are already enough."),
        React.createElement("div", null, ALREADY_ENOUGH.map((line, i) => (React.createElement("div", { key: i, style: {
                background: `linear-gradient(155deg, ${COLOR.rose}14, ${COLOR.card})`,
                border: `1px solid ${COLOR.rose}44`,
                borderRadius: 18,
                padding: "16px 18px",
                marginBottom: 11,
            } },
            React.createElement("p", { style: { fontFamily: FONT_DISPLAY, fontSize: 18, color: COLOR.ink, margin: 0, lineHeight: 1.5 } },
                React.createElement("span", { style: { color: COLOR.roseDeep, fontWeight: 600 } }, "You are enough"),
                " ",
                line)))))));
}
function OneSmallThingScreen({ trustedName, onBack }) {
    const [idx, setIdx] = useState(() => Math.floor(Math.random() * ONE_SMALL_THINGS.length));
    return (React.createElement("div", { className: "qr-screen" },
        React.createElement(TopBar, { onBack: onBack }),
        React.createElement("h2", { style: { fontFamily: FONT_DISPLAY, fontWeight: 500, fontSize: 22, color: COLOR.ink, margin: "8px 0 4px" } }, "One small thing"),
        React.createElement("p", { style: { fontFamily: FONT_BODY, color: COLOR.inkSoft, fontSize: 14, marginBottom: 20 } }, "Not a list. Just one. You can ignore it if it's not the right one."),
        React.createElement("div", { style: { backgroundColor: COLOR.card, border: `1px solid ${COLOR.line}`, borderLeft: `3px solid ${COLOR.moss}`, borderRadius: 20, padding: "30px 24px", textAlign: "center", minHeight: 120, display: "flex", alignItems: "center", justifyContent: "center" } },
            React.createElement("p", { style: { fontFamily: FONT_DISPLAY, fontSize: 21, color: COLOR.ink, margin: 0, lineHeight: 1.45 } }, ONE_SMALL_THINGS[idx])),
        React.createElement("div", { style: { marginTop: 20 } },
            React.createElement(PrimaryButton, { onClick: () => setIdx((i) => nextIndex(i, ONE_SMALL_THINGS.length)), color: COLOR.mossDeep }, "Show me a different one"))));
}
function SetItDownScreen({ onBack }) {
    const [down, setDown] = useState([]);
    const allDown = down.length === SET_IT_DOWN.length;
    function toggle(label) {
        setDown((d) => (d.includes(label) ? d.filter((x) => x !== label) : [...d, label]));
    }
    return (React.createElement("div", { className: "qr-screen" },
        React.createElement(TopBar, { onBack: onBack }),
        React.createElement("h2", { style: { fontFamily: FONT_DISPLAY, fontWeight: 500, fontSize: 22, color: COLOR.ink, margin: "8px 0 4px" } }, "Set it down"),
        React.createElement("p", { style: { fontFamily: FONT_BODY, color: COLOR.inkSoft, fontSize: 14, marginBottom: 20, lineHeight: 1.5 } }, "Tap each weight to set it in a box for now. You're not solving it \u2014 just putting it down."),
        React.createElement("div", null, SET_IT_DOWN.map((label) => {
            const isDown = down.includes(label);
            return (React.createElement("button", { key: label, onClick: () => toggle(label), className: "qr-btn", style: {
                    width: "100%",
                    textAlign: "left",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    backgroundColor: isDown ? COLOR.mistDeep : COLOR.card,
                    border: `1.5px solid ${isDown ? COLOR.line : COLOR.moss}55`,
                    borderRadius: 16,
                    padding: "16px 18px",
                    marginBottom: 10,
                    fontFamily: FONT_DISPLAY,
                    fontSize: 17,
                    color: isDown ? COLOR.inkSoft : COLOR.ink,
                    cursor: "pointer",
                    opacity: isDown ? 0.7 : 1,
                } },
                React.createElement("span", { style: { textDecoration: isDown ? "line-through" : "none" } }, label),
                React.createElement("span", { style: { fontSize: 18 } }, isDown ? "📦" : "○")));
        })),
        down.length > 0 && (React.createElement("div", { style: { marginTop: 16, backgroundColor: COLOR.dawnSoft + "55", border: `1px solid ${COLOR.dawn}`, borderRadius: 16, padding: "16px 18px" } },
            React.createElement("p", { style: { fontFamily: FONT_DISPLAY, fontSize: 16, color: COLOR.ink, margin: 0, lineHeight: 1.55 } }, allDown
                ? "All of it is in a box now. These will still be here later — you don't have to carry any of them right now."
                : "These will still be here later. You don't have to carry them all right now.")))));
}
function IsThisTrueScreen({ trustedName, onBack }) {
    const speaker = (trustedName === null || trustedName === void 0 ? void 0 : trustedName.trim()) ? trustedName.trim() : "your person";
    const questions = IS_THIS_TRUE_Q.map((q) => q === "What would your person probably say?" ? `What would ${speaker} probably say?` : q);
    return (React.createElement("div", { className: "qr-screen" },
        React.createElement(TopBar, { onBack: onBack }),
        React.createElement("h2", { style: { fontFamily: FONT_DISPLAY, fontWeight: 500, fontSize: 22, color: COLOR.ink, margin: "8px 0 16px" } }, "Is this true?"),
        React.createElement("p", { style: { fontFamily: FONT_BODY, fontSize: 13, color: COLOR.inkSoft, margin: "0 0 6px" } }, "When your brain says something like:"),
        React.createElement("div", { style: { backgroundColor: COLOR.mistDeep, borderRadius: 16, padding: "14px 16px", marginBottom: 20 } },
            React.createElement("p", { style: { fontFamily: FONT_DISPLAY, fontStyle: "italic", fontSize: 17, color: COLOR.inkSoft, margin: 0 } }, "\u201CI'm letting everyone down.\u201D")),
        React.createElement("p", { style: { fontFamily: FONT_BODY, fontSize: 13.5, color: COLOR.mossDeep, fontWeight: 600, marginBottom: 12 } }, "Gently ask yourself:"),
        React.createElement("div", null, questions.map((q, i) => (React.createElement("div", { key: i, style: {
                backgroundColor: COLOR.card,
                border: `1px solid ${COLOR.line}`,
                borderRadius: 16,
                padding: "16px 18px",
                marginBottom: 10,
                fontFamily: FONT_DISPLAY,
                fontSize: 17,
                color: COLOR.ink,
                lineHeight: 1.5,
            } }, q)))),
        React.createElement("p", { style: { fontFamily: FONT_BODY, fontSize: 13.5, color: COLOR.inkSoft, marginTop: 14, lineHeight: 1.55 } }, "Anxiety tells stories. Track records tell the truth.")));
}
function QuietModeScreen({ onBack }) {
    const [phase, setPhase] = useState("in");
    useEffect(() => {
        let t1, t2, mounted = true;
        function loop() {
            setPhase("in");
            t1 = setTimeout(() => {
                if (!mounted)
                    return;
                setPhase("out");
                t2 = setTimeout(loop, 6000);
            }, 4000);
        }
        loop();
        return () => { mounted = false; clearTimeout(t1); clearTimeout(t2); };
    }, []);
    return (React.createElement("div", { className: "qr-screen", style: {
            minHeight: "100%",
            background: `linear-gradient(180deg, ${COLOR.duskDeep}, ${COLOR.dusk})`,
            color: COLOR.duskInk,
            borderRadius: 28,
            padding: "24px 22px 40px",
            position: "relative",
            overflow: "hidden",
        } },
        React.createElement("div", { style: { display: "flex", justifyContent: "flex-start" } },
            React.createElement("button", { onClick: onBack, style: { background: "none", border: "none", cursor: "pointer", padding: 4, color: COLOR.duskInk, opacity: 0.7 } },
                React.createElement(ChevronLeft, { size: 22 }))),
        [[18, 40], [80, 30], [60, 70], [30, 90], [88, 80], [50, 18]].map(([l, t], i) => (React.createElement("div", { key: i, style: { position: "absolute", left: `${l}%`, top: `${t}px`, color: COLOR.dawn, fontSize: 11, opacity: 0.7 } }, "\u2726"))),
        React.createElement("div", { style: { textAlign: "center", marginTop: 18, marginBottom: 6, fontSize: 40 } }, "\uD83C\uDF19"),
        React.createElement("div", { style: { display: "flex", justifyContent: "center", margin: "8px 0 22px" } },
            React.createElement("div", { style: {
                    width: 140,
                    height: 140,
                    borderRadius: "50%",
                    backgroundColor: COLOR.dawn + "22",
                    border: `2px solid ${COLOR.dawn}66`,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    transform: `scale(${phase === "in" ? 1.16 : 0.84})`,
                    transition: `transform ${phase === "in" ? "4s" : "6s"} ease-in-out`,
                } },
                React.createElement("span", { style: { fontFamily: FONT_BODY, fontSize: 13.5, color: COLOR.dawn } }, phase === "in" ? "in…" : "out…"))),
        React.createElement("p", { style: { fontFamily: FONT_DISPLAY, fontStyle: "italic", fontSize: 18, textAlign: "center", lineHeight: 1.6, opacity: 0.92, margin: "0 18px" } }, "There's nothing to solve right now. Just breathe, and let the day be done.")));
}
function HugScreen({ trustedName, onBack }) {
    const [hugging, setHugging] = useState(false);
    const speaker = (trustedName === null || trustedName === void 0 ? void 0 : trustedName.trim()) ? trustedName.trim() : "your person";
    if (!hugging) {
        return (React.createElement("div", { className: "qr-screen" },
            React.createElement(TopBar, { onBack: onBack }),
            React.createElement("div", { style: { textAlign: "center", paddingTop: 30 } },
                React.createElement("div", { style: { fontSize: 40, marginBottom: 14 } }, "\uD83E\uDD17"),
                React.createElement("h2", { style: { fontFamily: FONT_DISPLAY, fontWeight: 500, fontSize: 23, color: COLOR.ink, marginBottom: 26 } }, "Would a hug help?"),
                React.createElement(PrimaryButton, { onClick: () => setHugging(true), color: COLOR.rose }, "Yes, please"),
                React.createElement("div", { style: { height: 10 } }),
                React.createElement(PrimaryButton, { onClick: onBack, color: COLOR.mossDeep }, "Not right now"))));
    }
    return (React.createElement("div", { className: "qr-screen" },
        React.createElement(TopBar, { onBack: onBack }),
        React.createElement("div", { style: {
                background: `linear-gradient(155deg, ${COLOR.rose}26, ${COLOR.card})`,
                border: `1px solid ${COLOR.rose}55`,
                borderRadius: 24,
                padding: "40px 26px",
                textAlign: "center",
                marginTop: 20,
            } },
            React.createElement("div", { style: { fontSize: 38, marginBottom: 18 } }, "\uD83E\uDEC2"),
            React.createElement("p", { style: { fontFamily: FONT_DISPLAY, fontSize: 19, fontStyle: "italic", color: COLOR.ink, margin: 0, lineHeight: 1.65 } }, "Imagine me wrapping my arms around you and reminding you that you don't have to face today alone."),
            React.createElement("p", { style: { fontFamily: FONT_DISPLAY, fontSize: 16, color: COLOR.roseDeep, margin: "18px 0 0", lineHeight: 1.7 } },
                "Right arm, left shoulder.",
                React.createElement("br", null),
                "Left arm, right shoulder.",
                React.createElement("br", null),
                "I've got you."),
            React.createElement("p", { style: { fontFamily: FONT_DISPLAY, fontSize: 14, color: COLOR.inkSoft, margin: "20px 0 0" } },
                "\u2014 ",
                speaker)),
        React.createElement("div", { style: { marginTop: 18 } },
            React.createElement(PrimaryButton, { onClick: onBack, color: COLOR.rose }, "Stay here a moment"))));
}
/* Gentle hub gathering the pressure-lifting pages */
function BreatheRoomScreen({ onBack, onPick }) {
    const items = [
        { key: "donthaveto", icon: "🫂", title: "You don't have to…", desc: "A page that just removes the pressure." },
        { key: "enough", icon: "❤️", title: "Already enough", desc: "You're enough, on every kind of day." },
        { key: "hug", icon: "🤗", title: "Would a hug help?", desc: "A hug from your person, in words." },
        { key: "onesmall", icon: "🌿", title: "One small thing", desc: "Just one gentle suggestion. Not a list." },
        { key: "setdown", icon: "📦", title: "Set it down", desc: "Put the heavy things in boxes for now." },
        { key: "isittrue", icon: "🧠", title: "Is this true?", desc: "A gentle reality check for a harsh thought." },
        { key: "quiet", icon: "🌙", title: "Quiet mode", desc: "Moon, stars, slow breath. Nothing to do." },
    ];
    return (React.createElement("div", { className: "qr-screen" },
        React.createElement(TopBar, { onBack: onBack }),
        React.createElement("h2", { style: { fontFamily: FONT_DISPLAY, fontWeight: 500, fontSize: 22, color: COLOR.ink, margin: "8px 0 4px" } }, "Take the weight off"),
        React.createElement("p", { style: { fontFamily: FONT_BODY, color: COLOR.inkSoft, fontSize: 14, marginBottom: 18 } }, "Nothing here asks anything of you. Open whatever sounds gentle."),
        React.createElement("div", null, items.map((it) => (React.createElement("button", { key: it.key, onClick: () => onPick(it.key), className: "qr-btn", style: {
                width: "100%",
                textAlign: "left",
                display: "flex",
                alignItems: "center",
                gap: 14,
                backgroundColor: COLOR.card,
                border: `1px solid ${COLOR.line}`,
                borderRadius: 18,
                padding: "15px 17px",
                marginBottom: 11,
                cursor: "pointer",
            } },
            React.createElement("span", { style: { fontSize: 23 } }, it.icon),
            React.createElement("span", null,
                React.createElement("span", { style: { display: "block", fontFamily: FONT_DISPLAY, fontWeight: 600, fontSize: 16, color: COLOR.ink } }, it.title),
                React.createElement("span", { style: { display: "block", fontFamily: FONT_BODY, fontSize: 12.5, color: COLOR.inkSoft, marginTop: 2 } }, it.desc))))))));
}
function EmergencyScreen({ onExit, trustedName, country }) {
    const [phase, setPhase] = useState("in");
    useEffect(() => {
        let t1, t2, mounted = true;
        function loop() {
            setPhase("in");
            t1 = setTimeout(() => {
                if (!mounted)
                    return;
                setPhase("out");
                t2 = setTimeout(loop, 6000);
            }, 4000);
        }
        loop();
        return () => {
            mounted = false;
            clearTimeout(t1);
            clearTimeout(t2);
        };
    }, []);
    const name = (trustedName === null || trustedName === void 0 ? void 0 : trustedName.trim()) ? trustedName.trim() : "someone you trust";
    return (React.createElement("div", { style: {
            minHeight: "100%",
            backgroundColor: COLOR.dusk,
            color: COLOR.duskInk,
            padding: "28px 22px 36px",
            borderRadius: 28,
        }, className: "qr-screen" },
        React.createElement("p", { style: { fontFamily: FONT_BODY, fontSize: 14, opacity: 0.8, textAlign: "center", marginBottom: 6 } }, "Let's slow down together."),
        React.createElement("h2", { style: { fontFamily: FONT_DISPLAY, fontWeight: 500, fontSize: 22, textAlign: "center", margin: "0 0 28px" } }, "You don't have to figure anything out right now."),
        React.createElement("div", { style: { display: "flex", justifyContent: "center", marginBottom: 14 } },
            React.createElement("div", { style: {
                    width: 130,
                    height: 130,
                    borderRadius: "50%",
                    backgroundColor: COLOR.dawn + "33",
                    border: `2px solid ${COLOR.dawn}`,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    transform: `scale(${phase === "in" ? 1.18 : 0.82})`,
                    transition: `transform ${phase === "in" ? "4s" : "6s"} ease-in-out`,
                } },
                React.createElement("span", { style: { fontFamily: FONT_BODY, fontSize: 14, color: COLOR.dawn } }, phase === "in" ? "Breathe in…" : "Breathe out…"))),
        React.createElement("p", { style: { fontFamily: FONT_BODY, fontSize: 14, textAlign: "center", opacity: 0.85, marginBottom: 28 } }, "Follow the circle for a few rounds. In as it grows, out as it shrinks."),
        React.createElement("div", { style: { backgroundColor: "#ffffff12", borderRadius: 18, padding: "16px 18px", marginBottom: 16 } },
            React.createElement("p", { style: { fontFamily: FONT_BODY, fontWeight: 600, fontSize: 14, marginBottom: 8 } }, "While you're here, try noticing:"),
            React.createElement("ul", { style: { fontFamily: FONT_BODY, fontSize: 14, lineHeight: 1.7, paddingLeft: 18, margin: 0, opacity: 0.92 } },
                React.createElement("li", null, "5 things you can see"),
                React.createElement("li", null, "4 things you can touch"),
                React.createElement("li", null, "3 things you can hear"))),
        React.createElement("div", { style: { backgroundColor: "#ffffff12", borderRadius: 18, padding: "16px 18px", marginBottom: 16 } },
            React.createElement("p", { style: { fontFamily: FONT_BODY, fontWeight: 600, fontSize: 14, marginBottom: 8 } }, "It can help to not be alone with this."),
            React.createElement("p", { style: { fontFamily: FONT_BODY, fontSize: 13.5, opacity: 0.9, marginBottom: 0 } },
                "If you can, reach out to ",
                name,
                " or anyone you trust \u2014 even just to say you're having a hard time.")),
        React.createElement("div", { style: { backgroundColor: COLOR.dawn + "22", border: `1px solid ${COLOR.dawn}55`, borderRadius: 18, padding: "16px 18px", marginBottom: 16 } },
            React.createElement("p", { style: { fontFamily: FONT_DISPLAY, fontStyle: "italic", fontSize: 15, lineHeight: 1.55, margin: 0, color: COLOR.dawnSoft } }, "If you're worried about hurting someone by saying you're overwhelmed, remember: being honest is an act of trust.")),
        React.createElement("div", { style: { backgroundColor: "#ffffff12", borderRadius: 18, padding: "16px 18px", marginBottom: 22 } },
            React.createElement("p", { style: { fontFamily: FONT_BODY, fontWeight: 600, fontSize: 14, marginBottom: 10 } }, "If this feels like more than you can carry alone:"),
            React.createElement("div", { style: { display: "flex", flexDirection: "column", gap: 8 } }, (CRISIS_RESOURCES[country] || CRISIS_RESOURCES.INT).map((r, i) => (React.createElement(ResourceRow, { key: i, icon: r.icon === "phone" ? React.createElement(Phone, { size: 15 }) : React.createElement(MessageCircle, { size: 15 }), text: r.text })))),
            React.createElement("p", { style: { fontFamily: FONT_BODY, fontSize: 12.5, opacity: 0.75, marginTop: 10 } }, "If you're in immediate danger, please contact emergency services right now.")),
        React.createElement(PrimaryButton, { onClick: onExit, color: COLOR.dawn }, "I'm steadier now \u2014 take me back")));
}
function ResourceRow({ icon, text }) {
    return (React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 8, fontFamily: FONT_BODY, fontSize: 13.5 } },
        React.createElement("span", { style: { opacity: 0.85 } }, icon),
        React.createElement("span", null, text)));
}
/* ---------- Things that are true right now ---------- */
function StableFactsScreen({ facts, setFacts, onBack }) {
    const [editing, setEditing] = useState(null); // index being edited, or "new"
    const [draft, setDraft] = useState("");
    function startEdit(i) {
        setEditing(i);
        setDraft(facts[i]);
    }
    function startNew() {
        setEditing("new");
        setDraft("");
    }
    function commitEdit() {
        const trimmed = draft.trim();
        if (!trimmed) {
            cancelEdit();
            return;
        }
        if (editing === "new") {
            setFacts([...facts, trimmed]);
        }
        else {
            const next = [...facts];
            next[editing] = trimmed;
            setFacts(next);
        }
        cancelEdit();
    }
    function cancelEdit() {
        setEditing(null);
        setDraft("");
    }
    function remove(i) {
        setFacts(facts.filter((_, idx) => idx !== i));
    }
    return (React.createElement("div", { className: "qr-screen" },
        React.createElement(TopBar, { onBack: onBack }),
        React.createElement("h2", { style: { fontFamily: FONT_DISPLAY, fontWeight: 500, fontSize: 22, color: COLOR.ink, margin: "8px 0 4px" } }, "Things that are true right now"),
        React.createElement("p", { style: { fontFamily: FONT_BODY, color: COLOR.inkSoft, fontSize: 14, marginBottom: 20, lineHeight: 1.5 } }, "Stable facts. Not feelings \u2014 facts. Come back to these when everything feels uncertain."),
        React.createElement("div", null, facts.map((fact, i) => (React.createElement("div", { key: i, style: {
                backgroundColor: COLOR.card,
                border: `1px solid ${COLOR.line}`,
                borderLeft: `3px solid ${COLOR.moss}`,
                borderRadius: 16,
                padding: "14px 16px",
                marginBottom: 9,
                display: "flex",
                alignItems: "flex-start",
                gap: 10,
            } }, editing === i ? (React.createElement("div", { style: { flex: 1 } },
            React.createElement("textarea", { autoFocus: true, value: draft, onChange: (e) => setDraft(e.target.value), rows: 2, style: {
                    width: "100%",
                    borderRadius: 10,
                    border: `1.5px solid ${COLOR.moss}`,
                    padding: "8px 10px",
                    fontFamily: FONT_DISPLAY,
                    fontSize: 15,
                    color: COLOR.ink,
                    resize: "none",
                    backgroundColor: COLOR.mist,
                } }),
            React.createElement("div", { style: { display: "flex", gap: 8, marginTop: 6 } },
                React.createElement("button", { onClick: commitEdit, className: "qr-btn", style: { flex: 1, background: COLOR.moss, color: "#fff", border: "none", borderRadius: 10, padding: "8px", fontFamily: FONT_BODY, fontSize: 13, fontWeight: 600, cursor: "pointer" } }, "Save"),
                React.createElement("button", { onClick: cancelEdit, className: "qr-btn", style: { flex: 1, background: "none", border: `1px solid ${COLOR.line}`, borderRadius: 10, padding: "8px", fontFamily: FONT_BODY, fontSize: 13, color: COLOR.inkSoft, cursor: "pointer" } }, "Cancel")))) : (React.createElement(React.Fragment, null,
            React.createElement("p", { style: { fontFamily: FONT_DISPLAY, fontSize: 16, color: COLOR.ink, margin: 0, lineHeight: 1.5, flex: 1 } }, fact),
            React.createElement("div", { style: { display: "flex", gap: 6, flexShrink: 0 } },
                React.createElement("button", { onClick: () => startEdit(i), style: { background: "none", border: "none", cursor: "pointer", color: COLOR.inkSoft, fontSize: 13, padding: "2px 6px", fontFamily: FONT_BODY } }, "edit"),
                React.createElement("button", { onClick: () => remove(i), style: { background: "none", border: "none", cursor: "pointer", color: COLOR.roseDeep, fontSize: 13, padding: "2px 6px", fontFamily: FONT_BODY } }, "\u2715")))))))),
        editing === "new" ? (React.createElement("div", { style: { marginTop: 10, backgroundColor: COLOR.card, border: `1.5px solid ${COLOR.moss}`, borderRadius: 16, padding: "14px 16px" } },
            React.createElement("textarea", { autoFocus: true, value: draft, onChange: (e) => setDraft(e.target.value), placeholder: "Something that is true right now\u2026", rows: 2, style: {
                    width: "100%",
                    border: "none",
                    outline: "none",
                    fontFamily: FONT_DISPLAY,
                    fontSize: 15,
                    color: COLOR.ink,
                    resize: "none",
                    backgroundColor: "transparent",
                } }),
            React.createElement("div", { style: { display: "flex", gap: 8, marginTop: 6 } },
                React.createElement("button", { onClick: commitEdit, className: "qr-btn", style: { flex: 1, background: COLOR.moss, color: "#fff", border: "none", borderRadius: 10, padding: "9px", fontFamily: FONT_BODY, fontSize: 13, fontWeight: 600, cursor: "pointer" } }, "Add"),
                React.createElement("button", { onClick: cancelEdit, className: "qr-btn", style: { flex: 1, background: "none", border: `1px solid ${COLOR.line}`, borderRadius: 10, padding: "9px", fontFamily: FONT_BODY, fontSize: 13, color: COLOR.inkSoft, cursor: "pointer" } }, "Cancel")))) : (React.createElement("button", { onClick: startNew, className: "qr-btn", style: {
                width: "100%",
                marginTop: 10,
                background: "none",
                border: `1.5px dashed ${COLOR.moss}`,
                borderRadius: 16,
                padding: "13px 16px",
                fontFamily: FONT_BODY,
                fontSize: 14,
                color: COLOR.mossDeep,
                cursor: "pointer",
                textAlign: "center",
            } }, "+ Add something true")),
        React.createElement("div", { style: { marginTop: 22, backgroundColor: COLOR.dawnSoft + "55", border: `1px solid ${COLOR.dawn}`, borderRadius: 16, padding: "14px 18px" } },
            React.createElement("p", { style: { fontFamily: FONT_BODY, fontSize: 13.5, color: COLOR.ink, margin: 0, lineHeight: 1.55 } }, "These are yours to edit any time. Make them specific \u2014 the more concrete, the more they hold."))));
}
/* ---------- Notice one small thing ---------- */
function NoticeScreen({ notices, onSave, onBack }) {
    const [text, setText] = useState("");
    const [saved, setSaved] = useState(false);
    function handleSave() {
        const trimmed = text.trim();
        if (!trimmed)
            return;
        onSave(trimmed);
        setSaved(true);
        setText("");
    }
    return (React.createElement("div", { className: "qr-screen" },
        React.createElement(TopBar, { onBack: onBack }),
        React.createElement("h2", { style: { fontFamily: FONT_DISPLAY, fontWeight: 500, fontSize: 22, color: COLOR.ink, margin: "8px 0 4px" } }, "Notice one small thing"),
        React.createElement("p", { style: { fontFamily: FONT_BODY, color: COLOR.inkSoft, fontSize: 14, marginBottom: 20, lineHeight: 1.5 } }, "Something from today \u2014 small is fine. A moment, a feeling, something that happened. Not a highlight. Just something real."),
        React.createElement("div", { style: { position: "relative" } },
            React.createElement("textarea", { value: text, onChange: (e) => setText(e.target.value), placeholder: "Something I noticed today\u2026", rows: 4, style: {
                    width: "100%",
                    borderRadius: 16,
                    border: `1.5px solid ${COLOR.line}`,
                    backgroundColor: COLOR.card,
                    padding: "14px 16px",
                    fontFamily: FONT_DISPLAY,
                    fontSize: 16,
                    color: COLOR.ink,
                    resize: "none",
                    lineHeight: 1.5,
                } })),
        saved && (React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 8, marginTop: 10, color: COLOR.mossDeep, fontFamily: FONT_BODY, fontSize: 13.5 } },
            React.createElement(Check, { size: 15 }),
            " Saved.")),
        React.createElement("div", { style: { marginTop: 14 } },
            React.createElement(PrimaryButton, { onClick: handleSave, disabled: !text.trim(), color: COLOR.moss }, "Save this notice")),
        notices.length > 0 && (React.createElement("div", { style: { marginTop: 28 } },
            React.createElement("p", { style: { fontFamily: FONT_BODY, fontSize: 12.5, color: COLOR.inkSoft, marginBottom: 10, fontWeight: 600 } }, "Things you've noticed before"),
            React.createElement("div", null, notices.slice(0, 10).map((n, i) => (React.createElement("div", { key: i, style: {
                    backgroundColor: COLOR.card,
                    border: `1px solid ${COLOR.line}`,
                    borderRadius: 14,
                    padding: "12px 15px",
                    marginBottom: 8,
                } },
                React.createElement("p", { style: { fontFamily: FONT_DISPLAY, fontStyle: "italic", fontSize: 15.5, color: COLOR.ink, margin: "0 0 3px", lineHeight: 1.5 } },
                    "\"",
                    n.text,
                    "\""),
                React.createElement("p", { style: { fontFamily: FONT_MONO, fontSize: 10.5, color: COLOR.inkSoft, margin: 0 } }, n.date)))))))));
}
/* ---------- When I'm spiralling — fast lane ---------- */
function SpiralingScreen({ onBack }) {
    const [step, setStep] = useState("breathe"); // "breathe" | "anchor"
    const [breathPhase, setBreathPhase] = useState("in");
    const [anchorIdx] = useState(() => Math.floor(Math.random() * ANCHORS.length));
    useEffect(() => {
        if (step !== "breathe")
            return;
        let t1, t2, mounted = true;
        function loop() {
            setBreathPhase("in");
            t1 = setTimeout(() => {
                if (!mounted)
                    return;
                setBreathPhase("out");
                t2 = setTimeout(loop, 6000);
            }, 4000);
        }
        loop();
        return () => { mounted = false; clearTimeout(t1); clearTimeout(t2); };
    }, [step]);
    if (step === "breathe") {
        return (React.createElement("div", { className: "qr-screen" },
            React.createElement(TopBar, { onBack: onBack }),
            React.createElement("h2", { style: { fontFamily: FONT_DISPLAY, fontWeight: 500, fontSize: 22, color: COLOR.ink, margin: "8px 0 4px" } }, "Let's slow it down."),
            React.createElement("p", { style: { fontFamily: FONT_BODY, color: COLOR.inkSoft, fontSize: 14, marginBottom: 10, lineHeight: 1.5 } }, "Nothing to do except breathe. In as the circle grows, out as it shrinks."),
            React.createElement("div", { style: { display: "flex", justifyContent: "center", margin: "10px 0 24px" } },
                React.createElement("div", { style: {
                        width: 160,
                        height: 160,
                        borderRadius: "50%",
                        backgroundColor: COLOR.moss + "22",
                        border: `2px solid ${COLOR.moss}`,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        transform: `scale(${breathPhase === "in" ? 1.18 : 0.82})`,
                        transition: `transform ${breathPhase === "in" ? "4s" : "6s"} ease-in-out`,
                    } },
                    React.createElement("span", { style: { fontFamily: FONT_BODY, fontSize: 14, fontWeight: 600, color: COLOR.mossDeep } }, breathPhase === "in" ? "in…" : "out…"))),
            React.createElement("div", { style: { backgroundColor: COLOR.card, border: `1px solid ${COLOR.line}`, borderRadius: 16, padding: "14px 18px", marginBottom: 22 } },
                React.createElement("p", { style: { fontFamily: FONT_DISPLAY, fontSize: 15, color: COLOR.inkSoft, margin: 0, lineHeight: 1.55, fontStyle: "italic" } }, "You don't have to fix anything right now. Just breathe until the edges soften a little.")),
            React.createElement(PrimaryButton, { onClick: () => setStep("anchor"), color: COLOR.mossDeep }, "The edges are softer \u2014 show me an anchor"),
            React.createElement("div", { style: { textAlign: "center", marginTop: 10 } },
                React.createElement(GhostLink, { onClick: onBack }, "I'm okay \u2014 take me back"))));
    }
    return (React.createElement("div", { className: "qr-screen" },
        React.createElement(TopBar, { onBack: () => setStep("breathe") }),
        React.createElement("h2", { style: { fontFamily: FONT_DISPLAY, fontWeight: 500, fontSize: 22, color: COLOR.ink, margin: "8px 0 16px" } }, "Come back to this."),
        React.createElement("div", { style: {
                background: `linear-gradient(155deg, ${COLOR.moss}18, ${COLOR.card})`,
                border: `1px solid ${COLOR.moss}44`,
                borderLeft: `3px solid ${COLOR.moss}`,
                borderRadius: 20,
                padding: "30px 24px",
                minHeight: 140,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                textAlign: "center",
                marginBottom: 22,
            } },
            React.createElement("p", { style: { fontFamily: FONT_DISPLAY, fontSize: 20, color: COLOR.ink, margin: 0, lineHeight: 1.6 } }, ANCHORS[anchorIdx])),
        React.createElement("p", { style: { fontFamily: FONT_BODY, fontSize: 13.5, color: COLOR.inkSoft, textAlign: "center", marginBottom: 22, lineHeight: 1.5 } }, "Read it slowly. More than once if you need to."),
        React.createElement(PrimaryButton, { onClick: onBack, color: COLOR.moss }, "I'm steadier \u2014 take me back")));
}
/* ----------------------------- root app ----------------------------- */
function GroundFloor() {
    const [navStack, setNavStack] = useState(["start"]);
    const screen = navStack[navStack.length - 1];
    const [primaryEmotion, setPrimaryEmotion] = useState(null);
    const [bodySel, setBodySel] = useState([]);
    const [thoughtSel, setThoughtSel] = useState([]);
    const [needSel, setNeedSel] = useState([]);
    const [phraseSel, setPhraseSel] = useState([]);
    const [message, setMessage] = useState("");
    const [trustedName, setTrustedName] = useState("");
    const [secondName, setSecondName] = useState("");
    const [yourName, setYourName] = useState("");
    const [country, setCountry] = useState("AU");
    const [recipient, setRecipient] = useState("");
    const [entries, setEntries] = useState([]);
    const [draft, setDraft] = useState({ stress: 5, ate: null, sleep: null });
    const [stableFacts, setStableFacts] = useState(DEFAULT_STABLE_FACTS);
    const [notices, setNotices] = useState([]);
    const [affirmations, setAffirmations] = useState(DEFAULT_MY_AFFIRMATIONS);
    const [sharedQuotes, setSharedQuotes] = useState(DEFAULT_SHARED_QUOTES);
    const [lauraVoice, setLauraVoice] = useState(LAURA_VOICE);
    const [loaded, setLoaded] = useState(false);
    useEffect(() => {
        (async () => {
            const [j, s, sf, no, aff, sq, lv] = await Promise.all([
                loadJournal(), loadSettings(), loadStableFacts(), loadNotices(),
                loadAffirmations(), loadSharedQuotes(), loadLauraVoice()
            ]);
            setEntries(j);
            if (s.yourName)
                setYourName(s.yourName);
            if (s.trustedName !== undefined && s.trustedName !== null)
                setTrustedName(s.trustedName);
            if (s.secondName !== undefined && s.secondName !== null)
                setSecondName(s.secondName);
            if (s.country)
                setCountry(s.country);
            setStableFacts(sf);
            setNotices(no);
            setAffirmations(aff);
            setSharedQuotes(sq);
            setLauraVoice(lv);
            setLoaded(true);
        })();
    }, []);
    useEffect(() => {
        if (!loaded)
            return;
        saveSettings({ yourName, trustedName, secondName, country });
    }, [yourName, trustedName, secondName, country, loaded]);
    useEffect(() => {
        if (!loaded)
            return;
        saveStableFacts(stableFacts);
    }, [stableFacts, loaded]);
    useEffect(() => {
        if (!loaded)
            return;
        saveAffirmations(affirmations);
    }, [affirmations, loaded]);
    useEffect(() => {
        if (!loaded)
            return;
        saveSharedQuotes(sharedQuotes);
    }, [sharedQuotes, loaded]);
    useEffect(() => {
        if (!loaded)
            return;
        saveLauraVoice(lauraVoice);
    }, [lauraVoice, loaded]);
    async function handleSaveNotice(text) {
        const entry = { text, date: todayLabel() };
        const next = [entry, ...notices];
        setNotices(next);
        await saveNotices(next);
    }
    function goTo(s) {
        setNavStack((stack) => [...stack, s]);
    }
    function goBack() {
        setNavStack((stack) => (stack.length > 1 ? stack.slice(0, -1) : stack));
    }
    function resetFlow() {
        setPrimaryEmotion(null);
        setBodySel([]);
        setThoughtSel([]);
        setNeedSel([]);
        setPhraseSel([]);
        setMessage("");
        setRecipient("");
        setDraft({ stress: 5, ate: null, sleep: null });
        setNavStack(["start"]);
    }
    function resetFlowKeepStart() {
        setPrimaryEmotion(null);
        setBodySel([]);
        setThoughtSel([]);
        setNeedSel([]);
        setPhraseSel([]);
        setMessage("");
        setRecipient("");
        setDraft({ stress: 5, ate: null, sleep: null });
    }
    const scores = scoreEmotions({ primaryKey: primaryEmotion, bodySel, thoughtSel });
    const topKey = topKeys(scores, 1)[0];
    function toggleIn(setFn) {
        return (i) => setFn((sel) => (sel.includes(i) ? sel.filter((x) => x !== i) : [...sel, i]));
    }
    async function handleClearJournal() {
        setEntries([]);
        await saveJournal([]);
    }
    async function handleSaveEntry() {
        var _a, _b;
        const entry = {
            id: Date.now(),
            date: todayLabel(),
            stress: draft.stress,
            ate: draft.ate,
            sleep: draft.sleep,
            emotion: ((_a = EMOTION_BY_KEY[topKey]) === null || _a === void 0 ? void 0 : _a.label) || (primaryEmotion ? (_b = EMOTION_BY_KEY[primaryEmotion]) === null || _b === void 0 ? void 0 : _b.label : null),
            need: needSel.length ? NEED_OPTIONS[needSel[0]] : null,
        };
        const next = [entry, ...entries];
        setEntries(next);
        await saveJournal(next);
        goTo("saved");
    }
    const stepIndex = FLOW.indexOf(screen) + 1;
    const showStep = stepIndex > 0;
    return (React.createElement("div", { style: {
            minHeight: "100vh",
            background: GRADIENT,
            backgroundColor: COLOR.mist,
            display: "flex",
            justifyContent: "center",
            fontFamily: FONT_BODY,
            position: "relative",
            overflow: "hidden",
        } },
        screen !== "emergency" && screen !== "weight-quiet" && (React.createElement("div", { style: {
                position: "fixed",
                top: "8%",
                left: "50%",
                transform: "translateX(-50%)",
                width: 220,
                height: 220,
                borderRadius: "50%",
                background: `radial-gradient(circle, ${COLOR.moss}26, transparent 72%)`,
                animation: "qr-ambient 9s ease-in-out infinite",
                pointerEvents: "none",
                zIndex: 0,
            } })),
        "      ",
        React.createElement(GlobalStyle, null),
        React.createElement("div", { style: { width: "100%", maxWidth: 460, padding: "20px 18px 50px" } },
            loaded && !yourName && screen !== "setup" && (React.createElement(SetupScreen, { onDone: ({ yourName: yn, personName, country: c }) => {
                    setYourName(yn);
                    setTrustedName(personName);
                    setCountry(c);
                } })),
            (!loaded || yourName || screen === "setup") && screen === "start" && (React.createElement(StartScreen, { yourName: yourName, onAlone: () => goTo("lessalone"), onCalm: () => goTo("calm"), onWords: () => goTo("quickwords"), onSort: () => { resetFlowKeepStart(); goTo("home-emotions"); }, onLook: () => goTo("home"), onSpiraling: () => goTo("spiraling") })),
            screen === "lessalone" && (React.createElement(LessAloneScreen, { trustedName: trustedName, onHug: () => goTo("weight-hug"), onWords: () => goTo("lauravoice"), onBack: goBack })),
            screen === "home-emotions" && (React.createElement(EmotionPickScreen, { onPick: (k) => {
                    setPrimaryEmotion(k);
                    goTo("body");
                }, onBack: goBack })),
            screen === "home" && (React.createElement(HomeScreen, { yourName: yourName, trustedName: trustedName, entryCount: entries.length, onBack: goBack, onPick: (k) => { setPrimaryEmotion(k); goTo("body"); }, onTimeline: () => goTo("timeline"), onSettings: () => goTo("settings"), onEmergency: () => goTo("emergency"), onAnchors: () => goTo("anchors"), onMyAffirmations: () => goTo("myaffirmations"), onAnalogies: () => goTo("analogies"), onReflections: () => goTo("reflections"), onShared: () => goTo("shared"), onCalm: () => goTo("calm"), onQuickWords: () => goTo("quickwords"), onLauraVoice: () => goTo("lauravoice"), onTranslator: () => goTo("translator"), onBreatheRoom: () => goTo("breatheroom"), onStableFacts: () => goTo("stablefacts"), onNotice: () => goTo("notice"), onSpiraling: () => goTo("spiraling") })),
            screen === "body" && (React.createElement(MultiSelectScreen, { title: "Where do you feel it?", subtitle: "In your body, right now.", options: BODY_OPTIONS, selected: bodySel, toggle: toggleIn(setBodySel), onContinue: () => goTo("thoughts"), onSkip: () => goTo("thoughts"), onBack: goBack, step: stepIndex })),
            screen === "thoughts" && (React.createElement(MultiSelectScreen, { title: "Which of these sound familiar?", options: THOUGHT_OPTIONS, selected: thoughtSel, toggle: toggleIn(setThoughtSel), onContinue: () => goTo("summary"), onSkip: () => goTo("summary"), onBack: goBack, step: stepIndex, extraCrisis: true, onCrisisPick: () => goTo("emergency") })),
            screen === "summary" && React.createElement(SummaryScreen, { scores: scores, onContinue: () => goTo("needs"), onBack: goBack }),
            screen === "needs" && (React.createElement(MultiSelectScreen, { title: "What do you need?", options: NEED_OPTIONS, selected: needSel, toggle: toggleIn(setNeedSel), onContinue: () => goTo("coping"), onSkip: () => goTo("coping"), onBack: goBack })),
            screen === "coping" && React.createElement(CopingScreen, { scores: scores, onContinue: () => goTo("relationship"), onBack: goBack }),
            screen === "relationship" && (React.createElement(RelationshipAskScreen, { trustedName: trustedName, secondName: secondName, onYes: (who) => {
                    setRecipient(who);
                    goTo("phrases");
                }, onNo: () => goTo("logprompt"), onAnchors: () => goTo("anchors"), onBack: goBack })),
            screen === "phrases" && (React.createElement(PhrasePickScreen, { recipient: recipient, selected: phraseSel, toggle: toggleIn(setPhraseSel), onContinue: () => {
                    setMessage(buildMessage(topKey, phraseSel.map((i) => RELATIONSHIP_PHRASES[i])));
                    goTo("message");
                }, onBack: goBack })),
            screen === "message" && (React.createElement(MessageScreen, { message: message, setMessage: setMessage, trustedName: recipient || trustedName, onBack: goBack, onDone: () => goTo("logprompt") })),
            screen === "logprompt" && (React.createElement(JournalLogScreen, { draft: draft, setDraft: setDraft, onSave: handleSaveEntry, onSkip: () => goTo("saved"), onBack: goBack })),
            screen === "saved" && React.createElement(SavedScreen, { onHome: resetFlow, onTimeline: () => goTo("timeline") }),
            screen === "timeline" && React.createElement(TimelineScreen, { entries: entries, onBack: goBack, onClear: handleClearJournal }),
            screen === "settings" && (React.createElement(SettingsScreen, { yourName: yourName, setYourName: setYourName, trustedName: trustedName, setTrustedName: setTrustedName, secondName: secondName, setSecondName: setSecondName, country: country, setCountry: setCountry, onBack: goBack, onClearAll: async () => {
                    await handleClearJournal();
                    setYourName("");
                    setTrustedName("");
                    setSecondName("");
                    setCountry("AU");
                    setStableFacts(DEFAULT_STABLE_FACTS);
                    setAffirmations(DEFAULT_MY_AFFIRMATIONS);
                    setSharedQuotes(DEFAULT_SHARED_QUOTES);
                    setNotices([]);
                    await saveSettings({ yourName: "", trustedName: "", secondName: "", country: "AU" });
                    await saveStableFacts(DEFAULT_STABLE_FACTS);
                    await saveAffirmations(DEFAULT_MY_AFFIRMATIONS);
                    await saveSharedQuotes(DEFAULT_SHARED_QUOTES);
                    setLauraVoice(LAURA_VOICE);
                    await saveLauraVoice(LAURA_VOICE);
                    await saveNotices([]);
                } })),
            screen === "anchors" && React.createElement(AnchorsScreen, { onBack: goBack }),
            screen === "myaffirmations" && (React.createElement(MyAffirmationsScreen, { affirmations: affirmations, setAffirmations: setAffirmations, onBack: goBack })),
            screen === "stablefacts" && (React.createElement(StableFactsScreen, { facts: stableFacts, setFacts: setStableFacts, onBack: goBack })),
            screen === "notice" && (React.createElement(NoticeScreen, { notices: notices, onSave: handleSaveNotice, onBack: goBack })),
            screen === "spiraling" && React.createElement(SpiralingScreen, { onBack: goBack }),
            screen === "analogies" && React.createElement(AnalogiesScreen, { onBack: goBack }),
            screen === "reflections" && React.createElement(ReflectionsScreen, { onBack: goBack }),
            screen === "shared" && (React.createElement(SharedQuotesScreen, { sharedQuotes: sharedQuotes, setSharedQuotes: setSharedQuotes, trustedName: trustedName, onBack: goBack })),
            screen === "calm" && React.createElement(CalmHubScreen, { onBack: goBack, onPick: (k) => goTo("calm-" + k) }),
            screen === "calm-breathe" && React.createElement(JustBreatheScreen, { onBack: goBack }),
            screen === "calm-box" && React.createElement(BoxBreathingScreen, { onBack: goBack }),
            screen === "calm-ground" && React.createElement(GroundingScreen, { onBack: goBack }),
            screen === "calm-pmr" && React.createElement(PMRScreen, { onBack: goBack }),
            screen === "quickwords" && React.createElement(QuickWordsScreen, { trustedName: trustedName, onBack: goBack }),
            screen === "translator" && React.createElement(BrainTranslatorScreen, { onBack: goBack }),
            screen === "lauravoice" && React.createElement(LauraVoiceScreen, { trustedName: trustedName, lauraVoice: lauraVoice, setLauraVoice: setLauraVoice, onBack: goBack }),
            screen === "breatheroom" && React.createElement(BreatheRoomScreen, { onBack: goBack, onPick: (k) => goTo("weight-" + k) }),
            screen === "weight-donthaveto" && React.createElement(YouDontHaveToScreen, { onBack: goBack }),
            screen === "weight-enough" && React.createElement(AlreadyEnoughScreen, { onBack: goBack }),
            screen === "weight-hug" && React.createElement(HugScreen, { trustedName: trustedName, onBack: goBack }),
            screen === "weight-onesmall" && React.createElement(OneSmallThingScreen, { trustedName: trustedName, onBack: goBack }),
            screen === "weight-setdown" && React.createElement(SetItDownScreen, { onBack: goBack }),
            screen === "weight-isittrue" && React.createElement(IsThisTrueScreen, { trustedName: trustedName, onBack: goBack }),
            screen === "weight-quiet" && React.createElement(QuietModeScreen, { onBack: goBack }),
            screen === "emergency" && (React.createElement(EmergencyScreen, { trustedName: trustedName, country: country, onExit: () => setNavStack(["home"]) })),
            screen !== "emergency" && screen !== "weight-quiet" && (React.createElement("div", { style: { textAlign: "center", marginTop: 34, fontFamily: FONT_DISPLAY, fontSize: 13, color: COLOR.inkSoft, opacity: 0.55, fontStyle: "italic" } }, "ground floor")))));
}
/* ---------- mount ---------- */
const root = ReactDOM.createRoot(document.getElementById("root"));
root.render(React.createElement(GroundFloor, null));
