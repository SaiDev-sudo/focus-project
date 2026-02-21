#!/usr/bin/env python3
"""Generate simple PNG icons for the Chrome extension."""
import os
import struct
import zlib

def create_png(size, output_path):
    """Create a simple blue keyboard icon as PNG."""
    # Create pixel data
    pixels = []
    cx, cy = size // 2, size // 2
    r = size // 2 - 1
    
    for y in range(size):
        row = []
        for x in range(size):
            dx, dy = x - cx, y - cy
            dist = (dx**2 + dy**2) ** 0.5
            
            # Circle background (blue gradient)
            if dist <= r:
                # Base color: blue to indigo gradient
                t = dist / r
                
                # Anti-aliasing at edge
                alpha = 255
                if dist > r - 1.5:
                    alpha = int(255 * (r - dist + 1.5) / 1.5)
                    alpha = max(0, min(255, alpha))
                
                # Inner glow
                inner = max(0, 1 - t * 1.2)
                
                red = int(59 + (99 - 59) * t)
                green = int(130 + (102 - 130) * t)
                blue = int(246 + (241 - 246) * t)
                
                # Add slight inner brightness
                red = min(255, red + int(20 * inner))
                green = min(255, green + int(20 * inner))
                blue = min(255, blue + int(10 * inner))
                
                row.append((red, green, blue, alpha))
            else:
                row.append((0, 0, 0, 0))
        pixels.append(row)
    
    # Draw keyboard lines
    key_size = max(2, size // 8)
    margin = size // 4
    spacing = max(3, size // 6)
    
    # Row 1
    y_row1 = cy - key_size // 2 - 1
    # Row 2  
    y_row2 = cy + key_size // 2 + 1
    
    for row_y in [y_row1, y_row2]:
        for kx in range(3):
            x_start = margin + kx * spacing
            x_end = x_start + key_size - 1
            for ky in range(key_size):
                for kxx in range(key_size):
                    px = x_start + kxx
                    py = row_y + ky
                    if 0 <= px < size and 0 <= py < size:
                        existing = pixels[py][px]
                        if existing[3] > 0:
                            pixels[py][px] = (255, 255, 255, min(255, existing[3]))
    
    # Encode as PNG
    def make_png(pixel_rows):
        def write_chunk(chunk_type, data):
            chunk_len = len(data)
            chunk = struct.pack('>I', chunk_len) + chunk_type + data
            crc = zlib.crc32(chunk_type + data) & 0xffffffff
            return chunk + struct.pack('>I', crc)
        
        # IHDR
        ihdr_data = struct.pack('>IIBBBBB', size, size, 8, 2, 0, 0, 0)  # 8-bit RGBA? Use 6 for RGBA
        ihdr_data = struct.pack('>II', size, size) + bytes([8, 6, 0, 0, 0])  # RGBA
        ihdr = write_chunk(b'IHDR', ihdr_data)
        
        # Image data
        raw_data = b''
        for row in pixel_rows:
            raw_data += b'\x00'  # filter type
            for r, g, b, a in row:
                raw_data += bytes([r, g, b, a])
        
        compressed = zlib.compress(raw_data, 9)
        idat = write_chunk(b'IDAT', compressed)
        iend = write_chunk(b'IEND', b'')
        
        return b'\x89PNG\r\n\x1a\n' + ihdr + idat + iend
    
    png_data = make_png(pixels)
    with open(output_path, 'wb') as f:
        f.write(png_data)
    print(f"Created {output_path} ({size}x{size})")

os.makedirs('icons', exist_ok=True)
for size in [16, 48, 128]:
    create_png(size, f'icons/icon{size}.png')
print("Icons created successfully!")
