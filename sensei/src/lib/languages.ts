/** Answer + voice languages. Shared by the browser (voice picker) and /api/chat (allowlist + prompt). */
export const LANGUAGES = [
  { code: "en-US", label: "English", name: "English", hello: "Hello! I am Sensei." },
  { code: "ja-JP", label: "日本語", name: "Japanese", hello: "こんにちは!先生です。" },
  { code: "en-IN", label: "English (India)", name: "Indian English", hello: "Hello! I am Sensei." },
  { code: "hi-IN", label: "हिन्दी", name: "Hindi", hello: "नमस्ते! मैं सेंसेई हूँ।" },
  { code: "bn-IN", label: "বাংলা", name: "Bengali", hello: "নমস্কার! আমি সেনসেই।" },
  { code: "ta-IN", label: "தமிழ்", name: "Tamil", hello: "வணக்கம்! நான் சென்செய்." },
  { code: "te-IN", label: "తెలుగు", name: "Telugu", hello: "నమస్కారం! నేను సెన్సెయ్." },
  { code: "mr-IN", label: "मराठी", name: "Marathi", hello: "नमस्कार! मी सेन्सेई आहे." },
  { code: "gu-IN", label: "ગુજરાતી", name: "Gujarati", hello: "નમસ્તે! હું સેન્સેઈ છું." },
  { code: "kn-IN", label: "ಕನ್ನಡ", name: "Kannada", hello: "ನಮಸ್ಕಾರ! ನಾನು ಸೆನ್ಸೈ." },
  { code: "ml-IN", label: "മലയാളം", name: "Malayalam", hello: "നമസ്കാരം! ഞാൻ സെൻസെയ്." },
  { code: "pa-IN", label: "ਪੰਜਾਬੀ", name: "Punjabi", hello: "ਸਤ ਸ੍ਰੀ ਅਕਾਲ! ਮੈਂ ਸੈਂਸੇਈ ਹਾਂ।" },
  { code: "ur-IN", label: "اردو", name: "Urdu", hello: "آداب! میں سینسئی ہوں۔" },
  { code: "ko-KR", label: "한국어", name: "Korean", hello: "안녕하세요! 저는 센세이입니다." },
  { code: "zh-CN", label: "中文", name: "Simplified Chinese", hello: "你好!我是老师。" },
  { code: "es-ES", label: "Español", name: "Spanish", hello: "¡Hola! Soy Sensei." },
  { code: "fr-FR", label: "Français", name: "French", hello: "Bonjour ! Je suis Sensei." },
  { code: "de-DE", label: "Deutsch", name: "German", hello: "Hallo! Ich bin Sensei." },
  { code: "pt-BR", label: "Português", name: "Portuguese", hello: "Olá! Eu sou o Sensei." },
  { code: "ar-SA", label: "العربية", name: "Arabic", hello: "مرحبا! أنا سينسي." },
] as const;

export type LanguageCode = (typeof LANGUAGES)[number]["code"];
export const DEFAULT_LANGUAGE: LanguageCode = "en-US";

export const findLanguage = (code: unknown) => LANGUAGES.find((l) => l.code === code);
