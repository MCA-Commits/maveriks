// Browser audio-recording helpers for voice replies.
export const MAX_VOICE_SECONDS = 60;
const MIMES = ["audio/webm;codecs=opus", "audio/ogg;codecs=opus", "audio/mp4"];

export const canRecord = () => !!window.MediaRecorder && !!navigator.mediaDevices?.getUserMedia;
export const pickMime = () => MIMES.find((t) => MediaRecorder.isTypeSupported(t)) || "";
export const formatClock = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
export const blobToBase64 = (blob) => new Promise((res, rej) => {
  const r = new FileReader();
  r.onload = () => res(String(r.result).split(",")[1]);
  r.onerror = rej;
  r.readAsDataURL(blob);
});
