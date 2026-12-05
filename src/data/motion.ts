import type { VideoEngine } from '../types';

export interface VideoEngineInfo {
  id: VideoEngine;
  label: string;
  /** How the engine treats prompts (UI help). */
  note: string;
  /** Engine ignores or misreads negation, so phrase everything positively. */
  positiveOnly: boolean;
  /** Has a separate negative-prompt box in its own UI. */
  negativeBox: boolean;
  audio: boolean;
  durations: number[];
  resolutions: string[];
}

export const VIDEO_ENGINES: VideoEngineInfo[] = [
  { id: 'mj', label: 'Midjourney Video', note: 'Animate an image: describe only the motion. Video takes only --motion, --raw, --loop, --end and --bs; image parameters are removed.', positiveOnly: false, negativeBox: false, audio: false, durations: [5], resolutions: ['480p (SD)', '720p (HD)'] },
  { id: 'grok', label: 'Grok Imagine', note: 'Image-to-video follows your image’s shape. Sound is generated with the clip, so describe what we hear. Pick length and resolution in the app.', positiveOnly: true, negativeBox: false, audio: true, durations: [6, 8, 10, 15], resolutions: ['480p', '720p', '1080p'] },
  { id: 'veo', label: 'Google Veo', note: 'Cinematic language works well; describe sound and ambience in the prompt for native audio.', positiveOnly: true, negativeBox: true, audio: true, durations: [4, 6, 8], resolutions: ['720p', '1080p'] },
  { id: 'kling', label: 'Kling', note: 'Keep the prompt positive; put anything to avoid in Kling’s separate negative prompt box.', positiveOnly: true, negativeBox: true, audio: true, durations: [5, 10], resolutions: ['720p', '1080p'] },
  { id: 'runway', label: 'Runway', note: 'Image-to-video: describe motion only, never the image. Positive phrasing only: negatives can cause the opposite.', positiveOnly: true, negativeBox: false, audio: false, durations: [5, 10], resolutions: ['720p', '1080p'] },
  { id: 'luma', label: 'Luma Ray', note: 'Natural cinematic sentences; camera moves named plainly.', positiveOnly: true, negativeBox: false, audio: false, durations: [5, 9], resolutions: ['720p', '1080p'] },
  { id: 'hailuo', label: 'Hailuo / MiniMax', note: 'Responds well to explicit camera instructions in plain words.', positiveOnly: true, negativeBox: false, audio: false, durations: [6, 10], resolutions: ['768p', '1080p'] },
  { id: 'seedance', label: 'Seedance', note: 'Short, clear motion sentences; one main action per shot.', positiveOnly: true, negativeBox: false, audio: true, durations: [5, 10], resolutions: ['720p', '1080p'] },
];
export const VIDEO_ENGINE_INDEX = Object.fromEntries(VIDEO_ENGINES.map((e) => [e.id, e])) as Record<VideoEngine, VideoEngineInfo>;

export const MOVES: { id: string; label: string; phrase: string }[] = [
  { id: 'hair', label: 'Hair & fabric drift', phrase: 'hair and fabric drift softly in a light breeze' },
  { id: 'blink', label: 'Blink & breathe', phrase: 'the subject blinks slowly and breathes' },
  { id: 'turn', label: 'Head turn', phrase: 'the subject turns their head gently towards the camera' },
  { id: 'smile', label: 'Gentle smile', phrase: 'a gentle smile slowly forms' },
  { id: 'petals', label: 'Falling petals', phrase: 'petals fall slowly through the frame' },
  { id: 'particles', label: 'Floating particles', phrase: 'glowing dust motes float upwards' },
  { id: 'clouds', label: 'Moving clouds', phrase: 'clouds roll steadily across the sky' },
  { id: 'water', label: 'Rippling water', phrase: 'the water ripples and shimmers' },
  { id: 'flicker', label: 'Flickering light', phrase: 'candle and lamp light flickers warmly' },
  { id: 'smoke', label: 'Curling smoke / mist', phrase: 'mist curls and drifts low across the ground' },
  { id: 'leaves', label: 'Swaying foliage', phrase: 'leaves and branches sway gently' },
  { id: 'rain', label: 'Rain', phrase: 'rain falls in fine silver streaks' },
  { id: 'snow', label: 'Snowfall', phrase: 'snowflakes drift down slowly' },
  { id: 'dance', label: 'Dance gesture', phrase: 'the figure moves through one graceful dance gesture' },
  { id: 'walk', label: 'Walks forward', phrase: 'the subject walks slowly towards the camera' },
  { id: 'colour', label: 'Powder burst', phrase: 'a burst of coloured powder blooms outwards' },
  { id: 'lights', label: 'Lights twinkle', phrase: 'small lights twinkle on one by one' },
  { id: 'pattern', label: 'Pattern unfolds', phrase: 'the ornamental pattern slowly unfolds and grows outwards' },
];

export const CAMERAS: { id: string; label: string; phrase: string }[] = [
  { id: 'static', label: 'Locked-off', phrase: 'the camera stays perfectly still' },
  { id: 'pushin', label: 'Slow push-in', phrase: 'the camera pushes in slowly' },
  { id: 'pullout', label: 'Pull-out reveal', phrase: 'the camera pulls back to reveal the wider scene' },
  { id: 'panl', label: 'Pan left', phrase: 'the camera pans slowly to the left' },
  { id: 'panr', label: 'Pan right', phrase: 'the camera pans slowly to the right' },
  { id: 'tiltup', label: 'Tilt up', phrase: 'the camera tilts up gradually' },
  { id: 'orbit', label: 'Orbit', phrase: 'the camera orbits slowly around the subject' },
  { id: 'crane', label: 'Crane up', phrase: 'the camera rises smoothly upwards like a crane shot' },
  { id: 'dolly', label: 'Dolly / tracking', phrase: 'the camera tracks alongside the subject' },
  { id: 'handheld', label: 'Subtle handheld', phrase: 'a subtle handheld sway keeps the shot alive' },
  { id: 'parallax', label: 'Parallax drift', phrase: 'a gentle parallax drift separates foreground and background' },
  { id: 'zoomin', label: 'Slow zoom', phrase: 'a slow, steady zoom tightens the frame' },
];

export const PACES: { id: string; label: string; phrase: string }[] = [
  { id: 'slow', label: 'Slow & calm', phrase: 'calm, unhurried pacing' },
  { id: 'slowmo', label: 'Slow motion', phrase: 'graceful slow motion' },
  { id: 'natural', label: 'Natural', phrase: 'natural real-time pacing' },
  { id: 'energetic', label: 'Energetic', phrase: 'lively, energetic pacing' },
  { id: 'timelapse', label: 'Time-lapse', phrase: 'a smooth time-lapse' },
];

export const ENDINGS: { id: string; label: string; phrase: string }[] = [
  { id: 'eyes', label: 'Settle on eyes', phrase: 'ending on a still close-up of the eyes' },
  { id: 'hold', label: 'Hold the pose', phrase: 'ending as the subject settles into a calm, held pose' },
  { id: 'reveal', label: 'Full reveal', phrase: 'ending on the full scene revealed' },
  { id: 'loopback', label: 'Return to start', phrase: 'ending exactly where it began so it loops seamlessly' },
  { id: 'fadeglow', label: 'Glow bloom', phrase: 'ending as warm light blooms across the frame' },
  { id: 'look', label: 'Look to camera', phrase: 'ending with the subject looking straight into the lens' },
];
