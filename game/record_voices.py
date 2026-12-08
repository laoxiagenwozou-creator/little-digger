"""Refresh the recorded Mandarin dialogue on a Mac with edge-tts installed."""

import asyncio
import json
import re
import subprocess
from pathlib import Path

import edge_tts

ROOT = Path(__file__).resolve().parent
VOICES = {
    "redpanda": ("zh-CN-YunxiaNeural", "+4Hz"),
    "kingfisher": ("zh-CN-YunxiNeural", "-3Hz"),
    "squirrel": ("zh-CN-XiaoyiNeural", "+2Hz"),
    "hedgehog": ("zh-CN-XiaoxiaoNeural", "+4Hz"),
    "penguin": ("zh-CN-YunxiNeural", "-3Hz"),
}


async def main():
    limit = asyncio.Semaphore(3)

    async def record(key, who, words):
        out = ROOT / "audio" / f"{key}.mp3"
        async with limit:
            if not out.exists():
                voice, pitch = VOICES[who]
                temp = out.with_suffix(".tmp")
                for attempt in range(3):
                    try:
                        recording = edge_tts.Communicate(words, voice, rate="-4%", pitch=pitch)
                        await asyncio.wait_for(recording.save(str(temp)), timeout=40)
                        if temp.stat().st_size < 1000:
                            raise ValueError(f"Empty recording for {key}")
                        temp.replace(out)
                        break
                    except Exception:
                        if attempt == 2:
                            raise
                        await asyncio.sleep(attempt + 1)
            info = subprocess.check_output(["afinfo", str(out)], text=True)
            return key, float(re.search(r"estimated duration: ([\d.]+)", info)[1])

    chapters = (("town", 6, "stories.json"), ("park", 16, "friends.json"), ("wonders", 26, "friends.json"))
    jobs = {}
    for chapter, start, filename in chapters:
        data = json.loads((ROOT / chapter / filename).read_text())
        jobs[chapter] = []
        for idx, item in enumerate(data, start=start):
            if chapter == "town":
                jobs[chapter].extend(record(f"thanks-{idx}-{i}", who, line) for i, (who, line) in enumerate(item["lines"]))
            else:
                jobs[chapter].append(record(f"thanks-{idx}-0", item["who"], item["thanks"]))
                jobs[chapter].append(record(f"egg-{idx}", item["who"], item["ask"]))
    durations = await asyncio.gather(*(asyncio.gather(*group) for group in jobs.values()))
    guide_keys = {
        "town": ("town-ready",),
        "park": ("egg-found", "egg-sticker"),
        "wonders": ("shortcut-open",),
    }
    for chapter, measurements in zip(jobs, durations):
        metadata = dict(measurements)
        for key in guide_keys[chapter]:
            info = subprocess.check_output(["afinfo", str(ROOT / "audio" / f"{key}.mp3")], text=True)
            metadata[key] = float(re.search(r"estimated duration: ([\d.]+)", info)[1])
        (ROOT / chapter / "durations.json").write_text(json.dumps(metadata, indent=2) + "\n")


if __name__ == "__main__":
    asyncio.run(main())
