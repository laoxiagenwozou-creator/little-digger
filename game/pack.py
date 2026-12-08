from pathlib import Path
import base64
import json
import re

ROOT = Path(__file__).parent
STYLES = {'STYLE': 'style.css', 'PARKSTYLE': 'park/style.css',
          'WONDERSTYLE': 'wonders/style.css', 'EDUSTYLE': 'edu/edu.css'}
SCRIPTS = {'MODEL': 'model.js', 'RENDER': 'render.js', 'AUDIO': 'audio.js',
           'CHARACTERS': 'town/characters.js', 'CELEBRATION': 'town/celebration.js',
           'PARK': 'park/park.js', 'WONDERS': 'wonders/scenes.js', 'GAME': 'game.js'}
EDU_FILES = ('catalog.js', 'profile.js', 'quiz.js', 'engine.js', 'ui.js')


def inline(template, styles, scripts):
    slots = {**styles, **scripts}
    for tag in slots:
        if template.count(f'/*{tag}*/') != 1:
            raise ValueError(f'Expected exactly one placeholder /*{tag}*/')
    for tag, source in scripts.items():
        slots[tag] = re.sub(r'</script', lambda m: r'<\/' + m[0][2:], source, flags=re.I)
    pattern = r'/\*(' + '|'.join(map(re.escape, slots)) + r')\*/'
    return re.sub(pattern, lambda m: slots[m[1]], template)


def pack():
    def read(name):
        return (ROOT / name).read_text(encoding='utf-8')

    def encoded(path):
        return base64.b64encode(path.read_bytes()).decode('ascii')

    assets = {}
    for f in sorted((ROOT / 'assets').glob('*')):
        mime = 'image/jpeg' if f.suffix == '.jpg' else 'image/png'
        assets[f.stem] = f'data:{mime};base64,' + encoded(f)

    stories = json.loads(read('town/stories.json'))
    friends = json.loads(read('park/friends.json')) + json.loads(read('wonders/friends.json'))
    stories += [dict(team=[f['who']], lines=[[f['who'], f['thanks']]]) for f in friends]
    durations = {}
    for folder in ('town', 'park', 'wonders'):
        durations.update(json.loads(read(folder + '/durations.json')))
    audio = {key: encoded(ROOT / 'audio' / (key + '.mp3'))
             for key in [*json.loads(read('voice-lines.json')), *durations]}
    audio['music'] = encoded(ROOT / 'audio/music.m4a')
    index = ROOT / 'edu/voice-keys.json'
    if index.is_file():
        for key in json.loads(read('edu/voice-keys.json')):
            if not re.fullmatch(r'edu-[a-z0-9]+(?:-[a-z0-9]+)*', key):
                raise ValueError(f'Invalid education audio key: {key}')
            clip = ROOT / 'audio' / (key + '.mp3')
            if clip.is_file():
                audio[key] = encoded(clip)
    data = {'FRIENDS': friends, 'ART': assets, 'STORIES': stories,
            'DURATIONS': durations, 'SOUND_DATA': audio}
    scripts = {tag: read(file) for tag, file in SCRIPTS.items()}
    scripts['ASSETS'] = ''.join(f'const {name}=' + json.dumps(value, ensure_ascii=False, separators=(',', ':')) + ';'
                                for name, value in data.items())
    scripts['EDU'] = '\n'.join(read('edu/' + file) for file in EDU_FILES)
    src = inline(read('index.html'), {tag: read(file) for tag, file in STYLES.items()}, scripts)
    for path in (ROOT / 'preview/index.html', ROOT.parent / 'ipad/Game/game.html'):
        path.parent.mkdir(exist_ok=True)
        path.write_text(src, encoding='utf-8')


if __name__ == '__main__':
    pack()
