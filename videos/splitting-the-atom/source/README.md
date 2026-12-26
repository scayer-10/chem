# Splitting the Atom: how to rebuild

1. Voice: `script.py` holds the narration. `gen.py af_heart` (kokoro-onnx, open-source voice model) writes the WAV and `timing.json`.
2. Picture: `npm i three@0.170 @fontsource/source-serif-4 @fontsource/barlow`, then `bash all.sh` renders 12 segments with Playwright + ffmpeg (make a `ch/` folder first). Every animation reads `timing.json`, so it follows the voice. If the length changes, update the 5075 frame total in `all.sh`.
3. Sound: `audio.py` synthesizes music and effects and mixes the voice (adjust the WAV path to match).
4. Join the segments with ffmpeg and add the audio and `captions.srt`.
