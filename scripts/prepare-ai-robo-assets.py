"""Losslessly crop/split the licensed AI robo GIF using its original Lottie markers.

No third-party packages. Compressed GIF image data and original timing are retained.
Usage: python scripts/prepare-ai-robo-assets.py path/to/original-ai-robo.gif
Source/derivation details are emitted beside the assets and recorded in the notices.
"""
import hashlib
import json
import struct
import sys
import zlib
from pathlib import Path

SOURCE_URL = 'https://lottiefiles.com/free-animation/ai-robo-ldhczFXzZC'
SOURCE_HASH = '0395c77a35273c1cc86ad6df9fbf4cda123b058824b50792b73c66dd8dd2e531'
# Frame ranges are half-open, taken from Main Scene.json markers in the source dotLottie.
# The full-canvas bootstrap frame 0 is omitted from idle; subsequent frames are independent.
STATES = {
    'idle': ('idle', 1, 29, True),
    'yes': ('yes', 31, 105, False),
    'no': ('no', 106, 180, False),
    'warning': ('alert', 181, 270, False),
    'loading': ('thinking', 271, 390, True),
    'waiting': ('jump', 391, 479, True),
}


def parse_gif(data):
    if data[:6] not in (b'GIF87a', b'GIF89a'):
        raise ValueError('Expected GIF input')
    pos = 13
    size = 3 * (2 ** ((data[10] & 7) + 1)) if data[10] & 128 else 0
    palette = data[pos:pos + size]
    pos += size
    frames, control = [], None
    while pos < len(data):
        tag = data[pos]
        pos += 1
        if tag == 0x3b:
            break
        if tag == 0x21:
            label = data[pos]
            pos += 1
            parts = []
            while data[pos]:
                length = data[pos]
                pos += 1
                parts.append(data[pos:pos + length])
                pos += length
            pos += 1
            if label == 0xf9:
                control = b''.join(parts)
        elif tag == 0x2c:
            x, y, width, height, flags = struct.unpack_from('<HHHHB', data, pos)
            pos += 9
            count = 3 * (2 ** ((flags & 7) + 1)) if flags & 128 else 0
            local = data[pos:pos + count]
            pos += count
            start = pos
            minimum = data[pos]
            pos += 1
            compressed = []
            while data[pos]:
                length = data[pos]
                pos += 1
                compressed.append(data[pos:pos + length])
                pos += length
            pos += 1
            if control is None:
                raise ValueError('Every frame needs timing/transparency metadata')
            frames.append(dict(x=x, y=y, width=width, height=height, flags=flags,
                               palette=local, control=control, minimum=minimum,
                               compressed=b''.join(compressed), payload=data[start:pos]))
            control = None
        else:
            raise ValueError(f'Unexpected GIF record {tag}')
    return palette, frames


def pixels(frame):
    """Decode only the chosen still frame; animation LZW blocks remain untouched."""
    data, minimum = frame['compressed'], frame['minimum']
    clear, bits, bitpos, previous = 1 << minimum, minimum + 1, 0, None
    table = [bytes([i]) for i in range(clear)] + [b'', b'']
    output = bytearray()
    while bitpos + bits <= len(data) * 8:
        byte = bitpos // 8
        code = (int.from_bytes(data[byte:byte + 3], 'little') >> (bitpos % 8)) & ((1 << bits) - 1)
        bitpos += bits
        if code == clear:
            table = [bytes([i]) for i in range(clear)] + [b'', b'']
            bits, previous = minimum + 1, None
            continue
        if code == clear + 1:
            break
        if code < len(table):
            entry = table[code]
        elif code == len(table) and previous:
            entry = previous + previous[:1]
        else:
            raise ValueError('Invalid LZW stream')
        output.extend(entry)
        if previous is not None and len(table) < 4096:
            table.append(previous + entry[:1])
            if len(table) == 1 << bits and bits < 12:
                bits += 1
        previous = entry
    if len(output) != frame['width'] * frame['height'] or frame['flags'] & 64:
        raise ValueError('Unexpected raster dimensions/interlacing')
    return output


def png_chunk(kind, value):
    return struct.pack('>I', len(value)) + kind + value + struct.pack('>I', zlib.crc32(kind + value))


def write_poster(path, frame, palette, crop):
    x, y, width, height = crop
    palette = frame['palette'] or palette
    transparent = frame['control'][3]
    if not frame['control'][0] & 1:
        raise ValueError('Expected transparent frames')
    canvas = bytearray([transparent]) * (width * height)
    raster = pixels(frame)
    for row in range(frame['height']):
        target = (frame['y'] - y + row) * width + frame['x'] - x
        canvas[target:target + frame['width']] = raster[row * frame['width']:(row + 1) * frame['width']]
    colors = [b'\x00\x00\x00\x00' if i == transparent else palette[i * 3:i * 3 + 3] + b'\xff'
              for i in range(len(palette) // 3)]
    rows = b''.join(b'\x00' + b''.join(colors[index] for index in canvas[row * width:(row + 1) * width])
                    for row in range(height))
    path.write_bytes(b'\x89PNG\r\n\x1a\n' + png_chunk(b'IHDR', struct.pack('>IIBBBBB', width, height, 8, 6, 0, 0, 0))
                     + png_chunk(b'IDAT', zlib.compress(rows, 9)) + png_chunk(b'IEND', b''))


def main():
    data = Path(sys.argv[1]).read_bytes()
    if hashlib.sha256(data).hexdigest() != SOURCE_HASH:
        raise ValueError('Input is not the verified original AI robo GIF')
    palette, frames = parse_gif(data)
    target = Path(__file__).resolve().parent.parent / 'public' / 'animations'
    target.mkdir(parents=True, exist_ok=True)
    manifest = dict(source=SOURCE_URL, sourceSha256=SOURCE_HASH, sourceFrames=len(frames),
                    license='/LICENSES/lottie-simple.txt', padding=6, states={})
    for name, (marker, start, end, loop) in STATES.items():
        selected = frames[start:end]
        if any((frame['control'][0] >> 2) & 7 != 2 for frame in selected):
            raise ValueError('Only independent, background-disposal frames may be split')
        x = min(frame['x'] for frame in selected) - 6
        y = min(frame['y'] for frame in selected) - 6
        width = max(frame['x'] + frame['width'] for frame in selected) + 6 - x
        height = max(frame['y'] + frame['height'] for frame in selected) + 6 - y
        output = bytearray(b'GIF89a' + struct.pack('<HH', width, height) + data[10:13] + palette)
        if loop:
            output.extend(b'\x21\xff\x0bNETSCAPE2.0\x03\x01\x00\x00\x00')
        for frame in selected:
            output.extend(b'\x21\xf9\x04' + frame['control'] + b'\x00\x2c')
            output.extend(struct.pack('<HHHHB', frame['x'] - x, frame['y'] - y,
                                      frame['width'], frame['height'], frame['flags']))
            output.extend(frame['palette'] + frame['payload'])
        output.append(0x3b)
        filename = f'ai-robo-{name}.gif'
        (target / filename).write_bytes(output)
        write_poster(target / f'ai-robo-{name}.png', selected[len(selected) // 2], palette, (x, y, width, height))
        duration = sum(struct.unpack_from('<H', frame['control'], 1)[0] * 10 for frame in selected)
        manifest['states'][name] = dict(marker=marker, startFrame=start, endFrameExclusive=end,
                                       frames=len(selected), durationMs=duration, loop=loop,
                                       crop=[x, y, width, height], file=filename)
        print(f'{name}: {len(selected)} frames, {width}x{height}, {duration}ms, {len(output)} bytes')
    (target / 'ai-robo-states.json').write_text(json.dumps(manifest, indent=2) + '\n', encoding='utf-8')


if __name__ == '__main__':
    if len(sys.argv) != 2:
        raise SystemExit(__doc__)
    main()
