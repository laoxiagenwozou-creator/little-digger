from pathlib import Path
import base64,json
root=Path(__file__).parent
assets={}
for f in sorted((root/'assets').glob('*')):
    data=base64.b64encode(f.read_bytes()).decode()
    mime='image/jpeg' if f.suffix=='.jpg' else 'image/png'
    assets[f.stem]='data:'+mime+';base64,'+data
src=(root/'index.html').read_text().replace('/*CHARACTERS*/',(root/'town/characters.js').read_text())
for tag,file in [('STYLE','style.css'),('PARKSTYLE','park/style.css'),('PARK','park/park.js'),('WONDERS','wonders/scenes.js'),('WONDERSTYLE','wonders/style.css'),('MODEL','model.js'),('RENDER','render.js'),('AUDIO','audio.js'),('CELEBRATION','town/celebration.js'),('GAME','game.js')]:
    src=src.replace('/*'+tag+'*/',(root/file).read_text())
edu = root / 'edu'
src = src.replace('/*EDUSTYLE*/', (edu / 'edu.css').read_text())
src = src.replace('/*EDU*/', '\n'.join((edu / name).read_text() for name in
                                     ('catalog.js', 'profile.js', 'engine.js', 'ui.js')))
audio={}
stories=json.loads((root/'town'/'stories.json').read_text())
durations=json.loads((root/'town'/'durations.json').read_text())
friends=json.loads((root/"park/friends.json").read_text())
friends += json.loads((root/"wonders/friends.json").read_text())
stories += [dict(team=[item["who"]], lines=[[item["who"],item["thanks"]]]) for item in friends]
durations.update(json.loads((root/"park/durations.json").read_text()))
durations.update(json.loads((root/"wonders/durations.json").read_text()))
for name in [*json.loads((root/'voice-lines.json').read_text()),*durations]:
    audio[name]=base64.b64encode((root/'audio'/(name+'.mp3')).read_bytes()).decode()
audio['music']=base64.b64encode((root/'audio'/'music.m4a').read_bytes()).decode()
src=src.replace('/*ASSETS*/','const FRIENDS='+json.dumps(friends,ensure_ascii=False)+';const ART='+json.dumps(assets,separators=(',',':'))+';const STORIES='+json.dumps(stories,ensure_ascii=False,separators=(',',':'))+';const DURATIONS='+json.dumps(durations,separators=(',',':'))+';const SOUND_DATA='+json.dumps(audio,separators=(',',':'))+';')
(root.parent/'ipad'/'Game'/'game.html').write_text(src)
(root/'preview').mkdir(exist_ok=True);(root/'preview'/'index.html').write_text(src)
