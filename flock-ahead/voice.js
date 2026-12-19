// The voice: short spoken lines that tell a small child what the game is about. A child of
// three cannot read, so the game speaks. The words are in the language of Coi Nè when the
// game runs inside Coi Nè (its settings are on the same site), else in the language of the
// browser. With the voice of Coi Nè turned off, the game says nothing.
//
// The lines are kind: a miss is "try again", never "wrong".

const LINES = {
  vi: {
    intro: ["Nhìn ra đường phía trước nha. Đường sắp quẹo bên nào thì vuốt bên đó. Vuốt lên là đi thẳng. Đoán đúng là có thêm một con chim!"],
    waiting: ["Con chim đang chờ trên bảng đó. Xe quẹo đúng bên đó là nó bay vô đàn."],
    correct: ["Đúng rồi! Thêm một con chim.", "Giỏi quá! Đàn chim đông hơn rồi.", "Hay quá! Chào bạn chim mới."],
    miss: ["Thử lại nha.", "Đường đi bên kia rồi. Thử lại nha."],
    red: ["Đèn đỏ rồi, chim đậu trên dây điện. Chạm từng con để đếm nha!"],
    launch: ["Muốn chim bay thật đẹp? Giữ ngón tay trên màn hình, nhìn đèn thật ngoài kia. Đèn xanh thì thả ra!"],
    perfect: ["Bay đẹp quá! Thêm một con chim.", "Đúng lúc luôn! Thêm một con chim."],
    early: ["Chưa đâu, đèn còn đỏ. Giữ lại nha."],
    counted: ["{n} con chim! Giỏi quá!"],
    idle: ["Đường phía trước quẹo bên nào vậy?", "Xe sắp đi thẳng hay quẹo?"],
  },
  en: {
    intro: ["Look at the road ahead. Which way will it bend? Swipe that way. Swipe up for straight on. Guess right, and a new bird joins the flock!"],
    waiting: ["That bird waits on the sign. When the car turns that way, it joins the flock."],
    correct: ["You got it! One more bird.", "Great guess! The flock grows.", "Yes! Say hi to the new bird."],
    miss: ["Try again.", "The road went the other way. Try again."],
    red: ["Red light! The birds sit on the wire. Tap each one to count them!"],
    launch: ["Want a perfect take-off? Hold a finger on the screen and watch the real light. Let go when it turns green!"],
    perfect: ["Perfect take-off! One more bird.", "Right on time! One more bird."],
    early: ["Not yet, the light is still red. Hold again."],
    counted: ["{n} birds! Well done!"],
    idle: ["Which way does the road go next?", "Straight on, or a turn?"],
  },
};

export const NUMBERS = {
  vi: ["không", "một", "hai", "ba", "bốn", "năm", "sáu", "bảy", "tám", "chín", "mười"],
  en: ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"],
};

function settings() {
  try {
    const s = JSON.parse(localStorage.getItem("coine.settings") || "null");
    if (s && typeof s === "object") return s;
  } catch {}
  return null;
}

export function makeVoice() {
  const coi = settings();
  const lang = coi && (coi.lang === "vi" || coi.lang === "en") ? coi.lang : (navigator.language || "").toLowerCase().startsWith("vi") ? "vi" : "en";
  const on = !coi || coi.voice !== false;
  const rate = coi && Number.isFinite(Number(coi.rate)) ? Math.min(1.3, Math.max(0.5, Number(coi.rate))) : 0.9;
  const chosen = coi && coi.voices ? coi.voices[lang] : null;
  const synth = typeof speechSynthesis !== "undefined" ? speechSynthesis : null;
  const said = {};
  const v = { lang, on: on && !!synth, last: null };

  function pickVoice(l = lang) {
    const list = synth.getVoices().filter((x) => (x.lang || "").toLowerCase().startsWith(l));
    return list.find((x) => x.voiceURI === chosen || x.name === chosen) || list.find((x) => x.localService) || list[0] || null;
  }

  function utter(text, l) {
    const u = new SpeechSynthesisUtterance(text);
    const voice = pickVoice(l);
    if (voice) u.voice = voice;
    u.lang = voice ? voice.lang : l === "vi" ? "vi-VN" : "en-US";
    u.rate = rate;
    synth.speak(u);
  }

  // A number, for the counting at a red light: in the language of the game, then in the
  // other one (the children learn both). A new number cuts the last one short.
  v.number = (n) => {
    const other = lang === "vi" ? "en" : "vi";
    const words = [NUMBERS[lang][n], NUMBERS[other][n]].filter(Boolean);
    v.last = { key: "number", text: words.join(" … ") };
    if (!v.on || !words.length) return v.last.text;
    synth.cancel();
    utter(words[0], lang);
    if (words[1]) utter(words[1], other);
    return v.last.text;
  };

  // key: a line of LINES. once: say it only one time. params: {n} in a line. Returns the
  // words, or null.
  v.say = (key, { once = false, interrupt = false, params = null } = {}) => {
    if (once && said[key]) return null;
    said[key] = (said[key] || 0) + 1;
    const options = LINES[lang][key];
    let text = options[(said[key] - 1) % options.length];
    if (params) for (const [k, val] of Object.entries(params)) text = text.replace(`{${k}}`, val);
    v.last = { key, text };
    if (!v.on) return text;
    if (synth.speaking && !interrupt) return null;
    if (interrupt) synth.cancel();
    utter(text, lang);
    return text;
  };
  return v;
}

export { LINES };
