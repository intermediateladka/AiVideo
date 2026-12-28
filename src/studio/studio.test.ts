import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildWordTimings,
  exportSrt,
  formatClock,
  formatSrtTime,
  getEpisodeDuration,
  getSceneBounds,
  parseScriptToScenes,
  resolveActiveScene,
  slugifyTitle,
} from './scriptParser';
import { PRESET_EPISODES, createBlankEpisode } from './presets';
import {
  MUSAFIR_CAFE_SERIES_ARC,
  buildSeriesPartTopic,
  getNextPendingSeriesPart,
  matchEpisodeToSeriesPart,
} from './seriesArc';
import { AUDIT_FILES, AUDIT_ISSUES } from './auditData';
import { buildPythonSetupFiles } from './pythonSetupPack';
import { hashVoiceKey, pickVoiceForScene } from './voiceService';

test('formatSrtTime formats hours, minutes, seconds and milliseconds accurately', () => {
  assert.equal(formatSrtTime(0), '00:00:00,000');
  assert.equal(formatSrtTime(67.5), '00:01:07,500');
  assert.equal(formatSrtTime(3661.234), '01:01:01,234');
  assert.equal(formatSrtTime(-5), '00:00:00,000');
});

test('formatClock formats compact mm:ss.t', () => {
  assert.equal(formatClock(0), '00:00.0');
  assert.equal(formatClock(12.39), '00:12.3');
  assert.equal(formatClock(75.5), '01:15.5');
});

test('getEpisodeDuration and getSceneBounds are consistent', () => {
  const ep = PRESET_EPISODES[0];
  const dur = getEpisodeDuration(ep);
  const bounds = getSceneBounds(ep);
  assert.equal(bounds.length, ep.scenes.length);
  assert.equal(bounds[0].start, 0);
  assert.ok(Math.abs(bounds[bounds.length - 1].end - dur) < 1e-6);
});

test('buildWordTimings and resolveActiveScene return valid lip-sync energy', () => {
  const ep = PRESET_EPISODES[0];
  const timings = buildWordTimings(ep);
  assert.ok(timings.length > 20);
  // Scene index 1 has teacher speaking: true
  const bounds = getSceneBounds(ep);
  const mid = bounds[1].start + (bounds[1].end - bounds[1].start) * 0.4;
  const active = resolveActiveScene(ep, mid, timings);
  assert.equal(active.index, 1);
  assert.ok(active.speakingEnergy > 0);
  // Clamping out-of-range time returns valid scene
  const endState = resolveActiveScene(ep, 9999, timings);
  assert.equal(endState.index, ep.scenes.length - 1);
});

test('exportSrt generates valid numbered SRT blocks', () => {
  const ep = PRESET_EPISODES.find((e) => e.id === 'chintu-late')!;
  const srt = exportSrt(ep, true);
  assert.ok(srt.includes('1\n00:00:00,000 -->'));
  assert.ok(srt.includes('चिंटू'));
  const srtEn = exportSrt(ep, false);
  assert.ok(srtEn.includes('Chintu roz school mein'));
});

test('parseScriptToScenes infers props, backgrounds and cast from script lines', () => {
  const hi = 'चिंटू के टिफिन से पराठा गायब।\nमैम ने गणित का सवाल पूछा।\nदीदी ने छक्का मारा!';
  const en = "Chintu ke tiffin se paratha gayab.\nMa'am ne maths sawaal poochha.\nDidi hit a six!";
  const scenes = parseScriptToScenes(hi, en, 1.1);
  assert.equal(scenes.length, 3);
  assert.equal(scenes[0].prop, 'tiffin');
  assert.equal(scenes[1].background, 'blackboard');
  assert.ok(scenes[1].actors.some((a) => a.role === 'teacher'));
  assert.ok(scenes[2].actors.some((a) => a.role === 'didi'));
});

test('audit covers all 43 uploaded files and python setup pack is complete', () => {
  assert.equal(AUDIT_FILES.length, 43);
  assert.ok(AUDIT_ISSUES.length >= 5);
  const ep = createBlankEpisode('Test Story!');
  const files = buildPythonSetupFiles(ep);
  const paths = files.map((f) => f.path);
  assert.ok(paths.includes('requirements.txt'));
  assert.ok(paths.includes('config.py'));
  assert.ok(paths.includes('engine/audio.py'));
  assert.ok(paths.includes('engine/narrator.py'));
  assert.ok(paths.includes('make_video.py'));
  assert.ok(paths.includes(`episodes/${slugifyTitle('Test Story!')}.json`));
});

test('featured cartoon episodes have pre-baked voices and voice picker maps characters', () => {
  for (const epId of [
    'musafir-cafe-novel',
    'musafir-cafe-chintu',
    'college-ka-fresher-party-3',
    'college-ka-fresher-party-2',
    'college-ka-fresher-party',
    'chintu-ki-love-story-5',
    'chintu-ki-love-story-4',
    'chintu-ki-love-story-3',
    'chintu-ki-love-story-2',
    'chintu-ki-love-story',
    'chintu-bukhaar',
    'chintu-bukhaar-2',
    'chintu-bukhaar-3',
    'chintu-bukhaar-4',
    'chintu-ka-paper',
    'chintu-ka-paper-2',
    'chintu-ka-paper-3',
  ]) {
    const ep = PRESET_EPISODES.find((e) => e.id === epId);
    assert.ok(ep);
    assert.equal(ep.scenes.length, 6);
    for (const sc of ep.scenes) {
      assert.ok(sc.voiceAssetUrl && sc.voiceAssetUrl.endsWith('.wav'));
      assert.ok(sc.voiceName);
    }
  }
  const musafirNovel = PRESET_EPISODES.find((e) => e.id === 'musafir-cafe-novel')!;
  assert.equal(musafirNovel.musicStyle, 'calm');
  assert.ok(getEpisodeDuration(musafirNovel) > 75);
  assert.ok(musafirNovel.scenes.every((sc) => sc.actors.some((a) => a.role === 'chintu')));
  const musafirCafe = PRESET_EPISODES.find((e) => e.id === 'musafir-cafe-chintu')!;
  assert.equal(musafirCafe.musicStyle, 'calm');
  assert.ok(getEpisodeDuration(musafirCafe) > 64);
  assert.ok(musafirCafe.scenes.every((sc) => sc.actors.some((a) => a.role === 'chintu')));
  const fresherParty3 = PRESET_EPISODES.find((e) => e.id === 'college-ka-fresher-party-3')!;
  assert.equal(fresherParty3.musicStyle, 'cheerful');
  assert.ok(getEpisodeDuration(fresherParty3) > 58);
  assert.ok(fresherParty3.scenes.some((sc) => sc.actors.some((a) => a.role === 'didi')));
  assert.ok(fresherParty3.scenes.some((sc) => sc.actors.some((a) => a.role === 'boss')));
  const fresherParty2 = PRESET_EPISODES.find((e) => e.id === 'college-ka-fresher-party-2')!;
  assert.equal(fresherParty2.musicStyle, 'match');
  assert.ok(getEpisodeDuration(fresherParty2) > 60);
  assert.ok(fresherParty2.scenes.some((sc) => sc.actors.some((a) => a.role === 'boss')));
  assert.ok(fresherParty2.scenes.some((sc) => sc.actors.some((a) => a.role === 'didi')));
  const fresherParty = PRESET_EPISODES.find((e) => e.id === 'college-ka-fresher-party')!;
  assert.equal(fresherParty.musicStyle, 'cheerful');
  assert.ok(getEpisodeDuration(fresherParty) > 52);
  assert.ok(fresherParty.scenes.some((sc) => sc.actors.some((a) => a.role === 'didi')));
  assert.ok(fresherParty.scenes.some((sc) => sc.actors.some((a) => a.role === 'chinta')));
  const loveStory5 = PRESET_EPISODES.find((e) => e.id === 'chintu-ki-love-story-5')!;
  assert.equal(loveStory5.musicStyle, 'cheerful');
  assert.ok(getEpisodeDuration(loveStory5) > 58);
  assert.ok(loveStory5.scenes.some((sc) => sc.actors.some((a) => a.role === 'chinta')));
  const loveStory4 = PRESET_EPISODES.find((e) => e.id === 'chintu-ki-love-story-4')!;
  assert.equal(loveStory4.musicStyle, 'calm');
  assert.ok(getEpisodeDuration(loveStory4) > 58);
  assert.ok(loveStory4.scenes.some((sc) => sc.actors.some((a) => a.role === 'chinta')));
  const loveStory3 = PRESET_EPISODES.find((e) => e.id === 'chintu-ki-love-story-3')!;
  assert.equal(loveStory3.musicStyle, 'match');
  assert.ok(getEpisodeDuration(loveStory3) > 62);
  assert.ok(loveStory3.scenes.some((sc) => sc.actors.some((a) => a.role === 'chinta')));
  const loveStory2 = PRESET_EPISODES.find((e) => e.id === 'chintu-ki-love-story-2')!;
  assert.equal(loveStory2.musicStyle, 'calm');
  assert.ok(getEpisodeDuration(loveStory2) > 55);
  assert.ok(loveStory2.scenes.some((sc) => sc.actors.some((a) => a.role === 'chinta')));
  const loveStory = PRESET_EPISODES.find((e) => e.id === 'chintu-ki-love-story')!;
  assert.equal(loveStory.musicStyle, 'calm');
  assert.ok(getEpisodeDuration(loveStory) > 60);
  assert.ok(loveStory.scenes.some((sc) => sc.actors.some((a) => a.role === 'chinta')));
  const chintaVoice = pickVoiceForScene({
    ...loveStory.scenes[3],
    voiceName: undefined,
  });
  assert.equal(chintaVoice.voice, 'Zephyr');
  const part2 = PRESET_EPISODES.find((e) => e.id === 'chintu-bukhaar-2')!;
  assert.equal(part2.musicStyle, 'calm');
  const part3 = PRESET_EPISODES.find((e) => e.id === 'chintu-bukhaar-3')!;
  assert.equal(part3.musicStyle, 'calm');
  assert.ok(getEpisodeDuration(part3) > 45);
  const part4 = PRESET_EPISODES.find((e) => e.id === 'chintu-bukhaar-4')!;
  assert.equal(part4.musicStyle, 'cheerful');
  assert.ok(getEpisodeDuration(part4) > 50);
  const paper = PRESET_EPISODES.find((e) => e.id === 'chintu-ka-paper')!;
  assert.equal(paper.musicStyle, 'cheerful');
  assert.ok(getEpisodeDuration(paper) > 48);
  const paper2 = PRESET_EPISODES.find((e) => e.id === 'chintu-ka-paper-2')!;
  assert.equal(paper2.musicStyle, 'cheerful');
  assert.ok(getEpisodeDuration(paper2) > 48);
  const paper3 = PRESET_EPISODES.find((e) => e.id === 'chintu-ka-paper-3')!;
  assert.equal(paper3.musicStyle, 'match');
  assert.ok(getEpisodeDuration(paper3) > 55);
  const bukhaar = PRESET_EPISODES.find((e) => e.id === 'chintu-bukhaar')!;
  const teacherVoice = pickVoiceForScene({
    ...bukhaar.scenes[4],
    voiceName: undefined,
  });
  assert.equal(teacherVoice.voice, 'Kore');
  const k1 = hashVoiceKey(bukhaar.scenes[0]);
  const k2 = hashVoiceKey({ ...bukhaar.scenes[0], narration: 'अलग डायलॉग' });
  assert.notEqual(k1, k2);
});

test('rebuilt Musafir Cafe Part 1-6 and 10-Part Series Arc hooks are complete', () => {
  const part6 = PRESET_EPISODES[0];
  assert.equal(part6.id, 'musafir-cafe-saga-part-6');
  assert.equal(part6.scenes.length, 8);
  assert.ok(getEpisodeDuration(part6) > 105);
  for (const sc of part6.scenes) {
    assert.ok(sc.voiceAssetUrl && sc.voiceAssetUrl.startsWith('/voices/musafir-cafe-part-6/'));
    assert.ok(sc.voiceName);
  }
  assert.ok(part6.scenes[7].headline.includes('PART 7 HOOK'));

  const part5 = PRESET_EPISODES.find((e) => e.id === 'musafir-cafe-saga-part-5')!;
  assert.ok(part5);
  assert.equal(part5.scenes.length, 8);
  assert.ok(getEpisodeDuration(part5) > 95);
  for (const sc of part5.scenes) {
    assert.ok(sc.voiceAssetUrl && sc.voiceAssetUrl.startsWith('/voices/musafir-cafe-part-5/'));
    assert.ok(sc.voiceName);
  }
  assert.ok(part5.scenes[7].headline.includes('PART 6 HOOK'));

  const part4 = PRESET_EPISODES.find((e) => e.id === 'musafir-cafe-saga-part-4')!;
  assert.ok(part4);
  assert.equal(part4.scenes.length, 8);
  assert.ok(getEpisodeDuration(part4) > 90);
  for (const sc of part4.scenes) {
    assert.ok(sc.voiceAssetUrl && sc.voiceAssetUrl.startsWith('/voices/musafir-cafe-part-4/'));
    assert.ok(sc.voiceName);
  }
  assert.ok(part4.scenes[7].headline.includes('PART 5 HOOK'));

  const part3 = PRESET_EPISODES.find((e) => e.id === 'musafir-cafe-saga-part-3')!;
  assert.ok(part3);
  assert.equal(part3.scenes.length, 8);
  assert.ok(getEpisodeDuration(part3) > 80);
  for (const sc of part3.scenes) {
    assert.ok(sc.voiceAssetUrl && sc.voiceAssetUrl.startsWith('/voices/musafir-cafe-part-3/'));
    assert.ok(sc.voiceName);
  }
  assert.ok(part3.scenes[7].headline.includes('PART 4 HOOK'));

  const part2 = PRESET_EPISODES.find((e) => e.id === 'musafir-cafe-saga-part-2')!;
  assert.ok(part2);
  assert.equal(part2.scenes.length, 8);
  assert.ok(getEpisodeDuration(part2) > 85);
  for (const sc of part2.scenes) {
    assert.ok(sc.voiceAssetUrl && sc.voiceAssetUrl.startsWith('/voices/musafir-cafe-part-2/'));
    assert.ok(sc.voiceName);
  }
  assert.ok(part2.scenes[7].headline.includes('PART 3 HOOK'));

  const part1 = PRESET_EPISODES.find((e) => e.id === 'musafir-cafe-saga-part-1')!;
  assert.ok(part1);
  assert.equal(part1.scenes.length, 8);
  assert.ok(getEpisodeDuration(part1) > 95);
  for (const sc of part1.scenes) {
    assert.ok(sc.voiceAssetUrl && sc.voiceAssetUrl.startsWith('/voices/musafir-cafe-part-1/'));
    assert.ok(sc.voiceName);
  }
  assert.ok(part1.scenes[7].headline.includes('PART 2 HOOK'));

  assert.equal(MUSAFIR_CAFE_SERIES_ARC.length, 10);
  MUSAFIR_CAFE_SERIES_ARC.forEach((part, idx) => {
    assert.equal(part.partNumber, idx + 1);
    assert.ok(part.openingHook.length > 20);
    assert.ok(part.storyBeat.length > 20);
    assert.ok(part.cliffhangerHook.length > 20);
  });

  assert.equal(matchEpisodeToSeriesPart(part1, MUSAFIR_CAFE_SERIES_ARC[0]), true);
  assert.equal(matchEpisodeToSeriesPart(part2, MUSAFIR_CAFE_SERIES_ARC[1]), true);
  assert.equal(matchEpisodeToSeriesPart(part3, MUSAFIR_CAFE_SERIES_ARC[2]), true);
  assert.equal(matchEpisodeToSeriesPart(part4, MUSAFIR_CAFE_SERIES_ARC[3]), true);
  assert.equal(matchEpisodeToSeriesPart(part5, MUSAFIR_CAFE_SERIES_ARC[4]), true);
  assert.equal(matchEpisodeToSeriesPart(part6, MUSAFIR_CAFE_SERIES_ARC[5]), true);
  const nextPart = getNextPendingSeriesPart(PRESET_EPISODES);
  assert.ok(nextPart);
  assert.equal(nextPart.partNumber, 7);

  const topic = buildSeriesPartTopic(nextPart);
  assert.ok(topic.includes(nextPart.openingHook));
  assert.ok(topic.includes(nextPart.cliffhangerHook));
});
