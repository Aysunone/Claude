import "server-only";
/** Optional Azure Speech fallback for browsers without speech features. The key stays on the server. */
export const speechConfigured = () => !!(process.env.AZURE_SPEECH_KEY && /^[a-z0-9]+$/.test(process.env.AZURE_SPEECH_REGION ?? ""));
const lang = { az: "az-AZ", ru: "ru-RU", en: "en-GB" }, voice = { az: "az-AZ-BanuNeural", ru: "ru-RU-SvetlanaNeural", en: "en-GB-SoniaNeural" };
type L = keyof typeof lang;
const xml = (s: string) => s.replace(/[<>&'"]/g, (c) => `&#${c.charCodeAt(0)};`);
export const synthesize = (text: string, l: L) => fetch(`https://${process.env.AZURE_SPEECH_REGION}.tts.speech.microsoft.com/cognitiveservices/v1`, { method: "POST", signal: AbortSignal.timeout(20_000), headers: { "Ocp-Apim-Subscription-Key": process.env.AZURE_SPEECH_KEY!, "Content-Type": "application/ssml+xml", "X-Microsoft-OutputFormat": "audio-24khz-48kbitrate-mono-mp3" }, body: `<speak version="1.0" xml:lang="${lang[l]}"><voice name="${voice[l]}">${xml(text)}</voice></speak>` });
export async function transcribe(wav: ArrayBuffer, l: L) {
  const r = await fetch(`https://${process.env.AZURE_SPEECH_REGION}.stt.speech.microsoft.com/speech/recognition/conversation/cognitiveservices/v1?language=${lang[l]}`, { method: "POST", signal: AbortSignal.timeout(20_000), headers: { "Ocp-Apim-Subscription-Key": process.env.AZURE_SPEECH_KEY!, "Content-Type": "audio/wav; codecs=audio/pcm; samplerate=16000", Accept: "application/json" }, body: wav });
  if (!r.ok) throw new Error(`Speech ${r.status}`);
  return String(((await r.json()) as { DisplayText?: string }).DisplayText ?? "");
}
