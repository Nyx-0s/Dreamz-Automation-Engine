import asyncio
import json
import sys
import edge_tts

async def main():
    text = sys.argv[1]
    voice = sys.argv[2] if len(sys.argv) > 2 else "en-US-AndrewMultilingualNeural"
    rate = sys.argv[3] if len(sys.argv) > 3 else "+8%"
    out_mp3 = sys.argv[4]
    out_json = sys.argv[5]

    voice_pool = [voice, "en-US-BrianMultilingualNeural", "en-US-ChristopherNeural"]
    last_err = None

    for attempt in range(6):
        use_voice = voice_pool[0] if attempt < 3 else voice_pool[min(attempt - 2, len(voice_pool) - 1)]
        words = []
        try:
            comm = edge_tts.Communicate(text, use_voice, rate=rate, boundary="WordBoundary")
            with open(out_mp3, "wb") as f:
                async for chunk in comm.stream():
                    ctype = chunk.get("type")
                    if ctype == "audio":
                        f.write(chunk["data"])
                    elif ctype == "WordBoundary":
                        offset_s = chunk["offset"] / 10_000_000.0
                        dur_s = chunk["duration"] / 10_000_000.0
                        words.append({
                            "word": chunk["text"],
                            "start": round(offset_s, 3),
                            "end": round(offset_s + dur_s, 3)
                        })
            if len(words) > 0:
                with open(out_json, "w", encoding="utf-8") as jf:
                    json.dump({"voice": use_voice, "words": words}, jf, indent=2)
                print(json.dumps({"ok": True, "voice": use_voice, "wordCount": len(words)}))
                return
        except Exception as e:
            last_err = e
            await asyncio.sleep(1.5 * (attempt + 1))

    raise RuntimeError(f"All edge-tts attempts failed: {last_err}")

if __name__ == "__main__":
    asyncio.run(main())
