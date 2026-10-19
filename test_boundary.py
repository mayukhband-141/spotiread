import asyncio, edge_tts

async def main():
    c = edge_tts.Communicate("Hello world, this is a test.", "en-US-ChristopherNeural", boundary="WordBoundary")
    async for chunk in c.stream():
        if chunk["type"] == "WordBoundary":
            print(chunk["offset"]/10000000, chunk["duration"]/10000000, chunk["text"])

asyncio.run(main())
