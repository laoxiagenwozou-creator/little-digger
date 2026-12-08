"""Generate the reusable AnaNeural clips. Only authoring needs Node and edge-tts."""
import asyncio
import json
from pathlib import Path
import shutil
import subprocess
import tempfile

ROOT = Path(__file__).resolve().parent
INDEX = ROOT / 'edu/voice-keys.json'
PHRASES = {
    'full': 'Full! Go build!', 'one-more': 'One more!', 'try-again': 'Try again!',
    'awesome': 'Awesome!', 'great': 'Great job!', 'count': "Let's count!",
    'order-done': 'Awesome! Order done!', 'build': "Let's build the",
    'dig': "Let's dig", 'find': "Let's find", 'thats': "That's", 'scoop': 'scoop of', 'scoops': 'scoops of',
}


def catalog():
    js = """const fs=require('node:fs'), vm=require('node:vm');
    const src=fs.readFileSync('edu/catalog.js','utf8');
    console.log(JSON.stringify(vm.runInNewContext(src+
      '\\n;[EDU_NUMBERS,EDU_MATERIALS.map(m=>m.en),EDU_LEVELS.map(l=>l.home)]')));"""
    numbers, materials, homes = json.loads(subprocess.check_output(['node', '-e', js], cwd=ROOT))
    entries = {}
    for kind, words in [('num', [n.capitalize() for n in numbers]), ('mat', materials), ('home', homes)]:
        entries.update({f'edu-{kind}-{i}': word for i, word in enumerate(words)})
    entries.update({'edu-' + key: text for key, text in PHRASES.items()})
    return entries


def valid_mp3(path):
    """Check consecutive complete MPEG Layer III frames, including ID3-prefixed files."""
    if not path.is_file():
        return False
    data = path.read_bytes()
    pos = 0
    if data.startswith(b'ID3') and len(data) >= 10:
        pos = 10 + sum((v & 127) << shift for v, shift in zip(data[6:10], (21, 14, 7, 0)))
    frames = 0
    while pos + 4 <= len(data):
        a, b, c = data[pos:pos+3]
        version, rate, freq = (b >> 3) & 3, c >> 4, (c >> 2) & 3
        if a != 255 or b & 0xe6 != 0xe2 or version == 1 or not 1 <= rate <= 14 or freq == 3:
            break
        bitrate = ((32,40,48,56,64,80,96,112,128,160,192,224,256,320) if version == 3
                   else (8,16,24,32,40,48,56,64,80,96,112,128,144,160))[rate-1]
        hz = (44100,48000,32000)[freq] // {3:1, 2:2, 0:4}[version]
        pos += (144000 if version == 3 else 72000) * bitrate // hz + ((c >> 1) & 1)
        frames += 1
    return frames >= 3 and (pos == len(data) or (len(data)-pos == 128 and data[pos:pos+3] == b'TAG'))


def compact(ffmpeg, source, dest):
    # Keep the soft beginnings of words, but trim long pauses between reusable clips.
    trim = 'silenceremove=start_periods=1:start_threshold=-55dB:start_silence='
    audio_filter = trim + '0.035,areverse,' + trim + '0.09,areverse'
    subprocess.run([ffmpeg, '-v', 'error', '-y', '-i', str(source), '-af', audio_filter,
                    '-ac', '1', '-ar', '24000', '-b:a', '32k', str(dest)], check=True)
    return dest if valid_mp3(dest) and dest.stat().st_size < source.stat().st_size else source


def write_index(entries):
    text = json.dumps(entries, ensure_ascii=False, indent=2) + '\n'
    if INDEX.is_file() and INDEX.read_text(encoding='utf-8') == text:
        return
    with tempfile.NamedTemporaryFile(mode='w', encoding='utf-8', dir=INDEX.parent, delete=False, suffix='.tmp') as f:
        f.write(text)
    temp = Path(f.name)
    temp.chmod(0o644)
    temp.replace(INDEX)


async def main():
    entries = catalog()
    previous = json.loads(INDEX.read_text()) if INDEX.exists() else {}
    if not previous:
        write_index(entries)
    folder = ROOT / 'audio'
    todo = [(key, text) for key, text in entries.items()
            if previous.get(key, text) != text or not valid_mp3(folder / (key+'.mp3'))]
    if todo:
        import edge_tts
        limit = asyncio.Semaphore(3)
        ffmpeg = shutil.which('ffmpeg')

        async def record(key, text):
            async with limit:
                with tempfile.TemporaryDirectory(dir=folder, suffix='.tmp') as tmp:
                    raw = Path(tmp) / 'source.mp3'
                    for attempt in range(3):
                        try:
                            voice = edge_tts.Communicate(text, 'en-US-AnaNeural', rate='-8%')
                            await asyncio.wait_for(voice.save(str(raw)), timeout=40)
                            if not valid_mp3(raw):
                                raise ValueError('Incomplete MP3: ' + key)
                            break
                        except Exception:
                            if attempt == 2:
                                raise
                            await asyncio.sleep(attempt + 1)
                    if ffmpeg:
                        raw = compact(ffmpeg, raw, Path(tmp) / 'mono.mp3')
                    raw.replace(folder / (key+'.mp3'))
                    print(key, flush=True)
        await asyncio.gather(*(record(key, text) for key, text in todo))
    write_index(entries)
    print(f'{len(todo)} generated; {len(entries)-len(todo)} valid clips reused.')


if __name__ == '__main__':
    asyncio.run(main())
