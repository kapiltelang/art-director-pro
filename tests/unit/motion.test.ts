import { describe, it, expect } from 'vitest';
import { buildMotionPrompt, positivise } from '../../src/lib/motion';
import { defaultState } from '../../src/lib/state';
import { VIDEO_ENGINES } from '../../src/data/motion';
import { assertClean } from './helpers';
import type { VideoEngine } from '../../src/types';

const make = (engine: VideoEngine) => {
  const s = defaultState();
  s.subject.main = 'a dancer in a courtyard';
  s.motion.engine = engine;
  s.motion.moves = ['leaves', 'smoke'];
  s.motion.camera = 'pushin';
  s.motion.ending = 'hold';
  return s;
};

describe('motion prompt', () => {
  it('is empty until a change over time is chosen', () => {
    expect(buildMotionPrompt(defaultState()).prompt).toBe('');
  });
  it.each(VIDEO_ENGINES.map((e) => e.id))('%s: describes only the change, clean output', (id) => {
    const s = make(id);
    const out = buildMotionPrompt(s);
    expect(out.prompt).toContain('Leaves and branches sway gently and mist curls');
    expect(out.prompt).toContain('The camera pushes in slowly.');
    expect(out.prompt).not.toContain('dancer'); // never re-describes the still
    assertClean(out.prompt);
    if (id !== 'mj') expect(out.prompt).not.toMatch(/--\w/);
  });
  it('Midjourney video: only video parameters, --bs omitted at its default 4', () => {
    const s = make('mj');
    s.motion.mjMotion = 'high'; s.motion.mjRaw = true; s.motion.mjLoop = true; s.motion.mjBs = 2;
    s.prompt.mj.stylize = 500; s.prompt.mj.sref = '123';
    const p = buildMotionPrompt(s).prompt;
    expect(p).toMatch(/ --motion high --raw --loop --bs 2$/);
    expect(p).not.toMatch(/--ar|--v |--stylize|--sref/);
    s.motion.mjLoop = false; s.motion.mjEnd = 'https://example.com/end.png'; s.motion.mjBs = 4; s.motion.mjRaw = false; s.motion.mjMotion = 'low';
    expect(buildMotionPrompt(s).prompt).toMatch(/ --motion low --end https:\/\/example\.com\/end\.png$/);
    s.motion.mjEnd = 'not a url';
    expect(buildMotionPrompt(s).prompt).toMatch(/ --motion low$/);
  });
  it('Grok Imagine: duration, resolution and sound as settings; sound described in the prompt', () => {
    const s = make('grok');
    s.motion.duration = 10; s.motion.resolution = '1080p'; s.motion.sound = 'sound of temple bells and wind';
    const out = buildMotionPrompt(s);
    expect(out.settings).toEqual(expect.arrayContaining(['Length: 10s', 'Resolution: 1080p', 'Audio: on']));
    expect(out.prompt).toContain('The soundtrack carries the sound of temple bells and wind.');
  });
  it('engines without audio never get a sound sentence', () => {
    const s = make('runway'); s.motion.sound = 'rain';
    expect(buildMotionPrompt(s).prompt).not.toMatch(/soundtrack/);
  });
  it('adds the 9:16 crop note only when the frame is not already 9:16', () => {
    const s = make('kling');
    expect(buildMotionPrompt(s).prompt).not.toContain('9:16 crop');
    s.prompt.aspect = '16:9';
    expect(buildMotionPrompt(s).prompt).toContain('survives a 9:16 crop');
    s.motion.crop916 = false;
    expect(buildMotionPrompt(s).prompt).not.toContain('9:16 crop');
  });
  it('positive phrasing for engines that ignore negatives; negative box only where it exists', () => {
    const s = make('runway');
    s.motion.customMove = 'no camera movement, no flicker';
    s.motion.camera = 'static';
    s.motion.negatives = 'morphing, text';
    const r = buildMotionPrompt(s);
    expect(r.prompt).not.toMatch(/\bno\b/i);
    expect(r.prompt).toContain('steady, even light');
    expect(r.negativeBox).toBe('');
    s.motion.engine = 'kling';
    expect(buildMotionPrompt(s).negativeBox).toBe('morphing, text');
    expect(positivise('without text')).toBe('clean frames free of lettering');
  });
});
