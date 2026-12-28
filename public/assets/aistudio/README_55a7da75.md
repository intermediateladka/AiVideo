# Video Studio

## Chintu ki Hindi kahaniyan

Nayi Chintu kahaniyon ke liye **HindiStory Plus** narrator use karein. Is PC par
project ke main folder mein `HindiStory Voice.cmd` hai.

1. Kahani Devanagari mein UTF-8 `.txt` file mein save karein. Ginti shabdon mein likhein.
2. File ko `HindiStory Voice.cmd` par drop karein. Bina file ke double-click karne
   par `output/Story/Chintu-Demo.txt` ki nayi recording banegi.
3. `output/Story` se editing ke liye WAV aur sunne ke liye MP3 lein. Har run
   mein alag naam milta hai. Purani recordings waise hi rehti hain.
4. Hindi SRT ka samay har line ki audio se banta hai. `.words.json` mein
   shabdon ka samay anumaan hai. Video export se pehle subtitles check karein.

PowerShell se bhi narration bana sakte hain.

```powershell
& "$env:LOCALAPPDATA\ChintuHindi\runtime\Scripts\python.exe" -X utf8 -B VideoStudio/voice_clone.py output/Story/Chintu-Demo.txt
```

HindiStory Plus adjusts the overall pitch and equalization after narration.
The target is the reference narrator's median pitch of about 112 Hz.
The local Python environment uses praat-parselmouth 0.4.7 for this step.
Use `--classic` at the end of the command for the original Demo 2 settings.
The Plus and classic versions save separate files with the same timing scheme.

The approved narrator profile and cleaned reference are local to this Windows
account under `%LOCALAPPDATA%\ChintuHindi\voices\HindiStory`. Keep that directory
private. Only generated output goes to the project's OneDrive folder. The local
engine uses Chatterbox Multilingual ONNX Q4 with a reference cleaned by Kim Vocal 2.
The separate `Hindi Voice.cmd` still uses the online Madhur voice.

## Music videos

1. Ramayan ka gaana `Music/Ramayan` mein rakhein. Retro gaana `Music/60s` mein rakhein.
2. Project folder mein **Make Video.cmd** par double-click karein.
3. **1** dabaane par pehle 12 seconds ka preview banta hai. **2** se poora video banta hai.

Both options process new songs in both folders. Look in `output/Ramayan` or
`output/60s` for 1080 × 1920 MP4s at 30 fps. Each folder has a separate
`previews` folder for 540 × 960 clips. Use a unique base filename for each
song within a folder. The title defaults to the filename without its extension.

Supported files include MP3, M4A, WAV, AAC, FLAC, OGG, Opus, MP4 and WebM.
The first audio stream supplies the music. The renderer uses the existing
Python installation with NumPy, SciPy and PyQt6, plus the FFmpeg executable,
font and drawing library in `Sunderkand_01`. Keep that folder in place.

## Optional timing and text

By default, scenes change about every seven seconds, near a detected musical
accent. The soundtrack includes subtle effects. To direct a song yourself,
put a UTF-8 file such as `Bhajan.json` beside `Bhajan.mp3`. This example
takes a 60-second clip beginning 15 seconds into the recording.

```json
{
  "start": 15,
  "duration": 60,
  "title": "श्री राम",
  "caption": "रामायण",
  "shots": [
    {"at": 0, "scene": "river"},
    {"at": 8.4, "scene": "devotion", "title": "जय श्री राम|जय हनुमान"},
    {"at": 17, "scene": "forest"},
    {"at": 27, "scene": "court"},
    {"at": 39, "scene": "river"},
    {"at": 50, "scene": "prayer"}
  ],
  "effects": [[0, "bell", -17], [8.4, "shimmer", -20, 0.25], [27, "drum", -19]]
}
```

All fields are optional. Omit `duration` to play to the end. Shot and effect
times are seconds from the start of the selected clip. Start shots at zero
and list them in increasing order. Use `|` for a second title line. A shot can
override either title or caption. Supply timed text for lyrics. The renderer
does not transcribe the music.

- **Ramayan** scenes include `river`, `devotion`, `court`, `forest` and `prayer`.
- **60s** scenes include `record` and `sunset`.
- Each effect takes seconds, name, gain in dB from −60 to 0 and optional pan
  from −1 (left) to 1 (right). Choose `bell`, `shimmer`, `wind`, `whoosh`,
  `arrow`, `vinyl`, `click` or `drum`. Set `"effects": []` to disable them.

## Rebuilding after edits

The launcher skips existing MP4s. To rebuild all previews in just the Ramayan
folder, run this from the project folder in PowerShell.

```powershell
py -X utf8 -B VideoStudio/studio.py Ramayan --preview --replace
```

Use `60s` for retro songs. Remove `--preview` to replace matching full videos.
