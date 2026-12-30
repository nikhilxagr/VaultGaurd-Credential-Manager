const SYMBOLS = "!@#$%^&*()-_=+[]{}<>?";
const NUMBERS = "0123456789";
const LOWER = "abcdefghijklmnopqrstuvwxyz";
const UPPER = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

const getRandomInt = (max) => {
  const cryptoApi = globalThis.crypto;
  if (!cryptoApi || typeof cryptoApi.getRandomValues !== "function") {
    throw new Error("Secure random number generator is unavailable.");
  }

  const buffer = new Uint32Array(1);
  const limit = Math.floor(0x100000000 / max) * max;

  let value;
  do {
    cryptoApi.getRandomValues(buffer);
    value = buffer[0];
  } while (value >= limit);

  return value % max;
};

const pick = (chars) => chars[getRandomInt(chars.length)];

const shuffle = (text) => {
  const array = text.split("");
  for (let i = array.length - 1; i > 0; i -= 1) {
    const j = getRandomInt(i + 1);
    [array[i], array[j]] = [array[j], array[i]];
  }
  return array.join("");
};

export const generateStrongPassword = (length = 16) => {
  const safeLength = Math.max(12, Math.min(length, 32));
  const all = `${LOWER}${UPPER}${NUMBERS}${SYMBOLS}`;

  let output = `${pick(LOWER)}${pick(UPPER)}${pick(NUMBERS)}${pick(SYMBOLS)}`;

  while (output.length < safeLength) {
    output += pick(all);
  }

  return shuffle(output);
};

export const estimateStrength = (password) => {
  if (!password) {
    return { score: 0, label: "Empty", percent: 0, tone: "weak" };
  }

  let score = 0;

  if (password.length >= 8) score += 1;
  if (password.length >= 12) score += 1;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score += 1;
  if (/\d/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password)) score += 1;

  const levels = [
    { label: "Very weak", percent: 12, tone: "weak" },
    { label: "Weak", percent: 28, tone: "weak" },
    { label: "Fair", percent: 45, tone: "medium" },
    { label: "Good", percent: 65, tone: "medium" },
    { label: "Strong", percent: 82, tone: "strong" },
    { label: "Excellent", percent: 100, tone: "strong" },
  ];

  return {
    score,
    label: levels[score].label,
    percent: levels[score].percent,
    tone: levels[score].tone,
  };
};
