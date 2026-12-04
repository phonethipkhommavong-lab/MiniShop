const SAFE_DATA_IMAGE_REGEX = /^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=\s]+$/i;

export const STORE_BANNER_RECOMMENDED_WIDTH = 1700;
export const STORE_BANNER_RECOMMENDED_HEIGHT = 400;
export const STORE_BANNER_MIN_WIDTH = 1700;
export const STORE_BANNER_MIN_HEIGHT = 400;

export const STORE_BANNER_GUIDE_TH =
  'ควรใช้รูปภาพความคมชัดระดับ Full HD ถึง 4K เพื่อให้หน้าร้านของคุณดูสวยงามและน่าเชื่อถือ';
export const STORE_BANNER_GUIDE_LO =
  'ຄວນໃຊ້ຮູບພາບຄວາມຄົມຊັດລະດັບ Full HD ເຖິງ 4K ເພື່ອໃຫ້ໜ້າຮ້ານຂອງທ່ານສວຍງາມ ແລະ ໜ້າເຊື່ອຖື';

export function isSafeImageUrl(url: string | undefined | null): boolean {
  if (!url || typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/')) return true;
  if (SAFE_DATA_IMAGE_REGEX.test(trimmed)) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function sanitizeImageUrl(url: string | undefined | null, fallback = ''): string {
  if (isSafeImageUrl(url)) {
    return (url as string).trim();
  }
  return fallback;
}

/**
 * Safely decodes an uploaded image File and re-encodes it as a compact raster JPEG/PNG data URL.
 * Re-encoding through canvas strips any embedded script payloads and keeps localStorage lightweight.
 */
export function compressImageFileToDataUrl(
  file: File,
  maxDimension = 720,
  quality = 0.82
): Promise<string> {
  return new Promise((resolve, reject) => {
    const allowedMime = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp', 'image/gif'];
    if (!allowedMime.includes(file.type.toLowerCase())) {
      reject(new Error('ຮອງຮັບສະເພາະໄຟລ໌ຮູບພາບ PNG, JPG, WEBP ຫຼື GIF ເທົ່ານັ້ນ'));
      return;
    }
    if (file.size > 12 * 1024 * 1024) {
      reject(new Error('ຂະໜາດໄຟລ໌ຮູບພາບຕ້ອງບໍ່ເກີນ 12 MB'));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('ບໍ່ສາມາດອ່ານໄຟລ໌ຮູບພາບໄດ້'));
    reader.onload = () => {
      const rawDataUrl = String(reader.result || '');
      const img = new Image();
      img.onerror = () => reject(new Error('ໄຟລ໌ຮູບພາບບໍ່ຖືກຕ້ອງ'));
      img.onload = () => {
        let { width, height } = img;
        if (width > maxDimension || height > maxDimension) {
          if (width >= height) {
            height = Math.max(1, Math.round((height * maxDimension) / width));
            width = maxDimension;
          } else {
            width = Math.max(1, Math.round((width * maxDimension) / height));
            height = maxDimension;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('ບໍ່ສາມາດປະມວນຜົນຮູບພາບໄດ້'));
          return;
        }
        const usePng = file.type.toLowerCase() === 'image/png';
        if (!usePng) {
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, width, height);
        }
        ctx.drawImage(img, 0, 0, width, height);
        const output = usePng
          ? canvas.toDataURL('image/png')
          : canvas.toDataURL('image/jpeg', quality);
        resolve(output);
      };
      img.src = rawDataUrl;
    };
    reader.readAsDataURL(file);
  });
}

function colorDist(
  r1: number,
  g1: number,
  b1: number,
  r2: number,
  g2: number,
  b2: number
): number {
  const dr = r1 - r2;
  const dg = g1 - g2;
  const db = b1 - b2;
  return Math.sqrt(dr * dr + dg * dg + db * db);
}

/**
 * Site-wide Standard Logo Processor:
 * Automatically removes any solid background (white, black, or solid color) connected to the edges
 * and outputs a crisp, auto-trimmed transparent PNG suitable for both Light Mode and Dark Mode.
 */
export function processLogoFileToTransparentDataUrl(
  file: File,
  maxDimension = 420
): Promise<string> {
  return new Promise((resolve, reject) => {
    const allowedMime = [
      'image/png',
      'image/jpeg',
      'image/jpg',
      'image/webp',
      'image/gif',
    ];
    if (!allowedMime.includes(file.type.toLowerCase())) {
      reject(new Error('ຮອງຮັບສະເພາະໄຟລ໌ໂລໂກ້ PNG, JPG, WEBP ຫຼື GIF ເທົ່ານັ້ນ'));
      return;
    }
    if (file.size > 12 * 1024 * 1024) {
      reject(new Error('ຂະໜາດໄຟລ໌ໂລໂກ້ຕ້ອງບໍ່ເກີນ 12 MB'));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('ບໍ່ສາມາດອ່ານໄຟລ໌ໂລໂກ້ໄດ້'));
    reader.onload = () => {
      const rawDataUrl = String(reader.result || '');
      const img = new Image();
      img.onerror = () => reject(new Error('ໄຟລ໌ໂລໂກ້ບໍ່ຖືກຕ້ອງ'));
      img.onload = () => {
        let width = img.naturalWidth || img.width;
        let height = img.naturalHeight || img.height;
        if (width <= 0 || height <= 0) {
          reject(new Error('ບໍ່ສາມາດອ່ານຂະໜາດໂລໂກ້ໄດ້'));
          return;
        }
        if (width > maxDimension || height > maxDimension) {
          if (width >= height) {
            height = Math.max(1, Math.round((height * maxDimension) / width));
            width = maxDimension;
          } else {
            width = Math.max(1, Math.round((width * maxDimension) / height));
            height = maxDimension;
          }
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) {
          reject(new Error('ບໍ່ສາມາດປະມວນຜົນໂລໂກ້ໄດ້'));
          return;
        }
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.clearRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);

        const imageData = ctx.getImageData(0, 0, width, height);
        const data = imageData.data;

        // 1. Sample border pixels to detect whether logo is already transparent or has a solid background
        let borderCount = 0;
        let transparentBorderCount = 0;
        const borderSamples: Array<[number, number, number]> = [];

        const recordBorderPixel = (x: number, y: number) => {
          const idx = (y * width + x) * 4;
          borderCount += 1;
          if (data[idx + 3] < 24) {
            transparentBorderCount += 1;
          } else {
            borderSamples.push([data[idx], data[idx + 1], data[idx + 2]]);
          }
        };

        for (let x = 0; x < width; x++) {
          recordBorderPixel(x, 0);
          if (height > 1) recordBorderPixel(x, height - 1);
        }
        for (let y = 1; y < height - 1; y++) {
          recordBorderPixel(0, y);
          if (width > 1) recordBorderPixel(width - 1, y);
        }

        const alreadyTransparent =
          borderCount > 0 && transparentBorderCount / borderCount >= 0.2;

        if (!alreadyTransparent && borderSamples.length > 0) {
          // Quantize border colors into coarse buckets to find dominant background color(s)
          const buckets = new Map<
            string,
            { count: number; rSum: number; gSum: number; bSum: number }
          >();
          for (const [r, g, b] of borderSamples) {
            const key = `${Math.round(r / 16)},${Math.round(g / 16)},${Math.round(b / 16)}`;
            const entry = buckets.get(key) || { count: 0, rSum: 0, gSum: 0, bSum: 0 };
            entry.count += 1;
            entry.rSum += r;
            entry.gSum += g;
            entry.bSum += b;
            buckets.set(key, entry);
          }

          const sortedBuckets = Array.from(buckets.values()).sort(
            (a, b) => b.count - a.count
          );
          const dominantColors: Array<[number, number, number]> = [];
          if (sortedBuckets[0] && sortedBuckets[0].count / borderSamples.length >= 0.22) {
            dominantColors.push([
              Math.round(sortedBuckets[0].rSum / sortedBuckets[0].count),
              Math.round(sortedBuckets[0].gSum / sortedBuckets[0].count),
              Math.round(sortedBuckets[0].bSum / sortedBuckets[0].count),
            ]);
          }
          // Add secondary dominant border color if close or substantial (e.g. subtle JPEG shadow/border)
          if (sortedBuckets[1] && sortedBuckets[1].count / borderSamples.length >= 0.18) {
            const c2: [number, number, number] = [
              Math.round(sortedBuckets[1].rSum / sortedBuckets[1].count),
              Math.round(sortedBuckets[1].gSum / sortedBuckets[1].count),
              Math.round(sortedBuckets[1].bSum / sortedBuckets[1].count),
            ];
            if (
              dominantColors.length === 0 ||
              colorDist(
                dominantColors[0][0],
                dominantColors[0][1],
                dominantColors[0][2],
                c2[0],
                c2[1],
                c2[2]
              ) <= 65
            ) {
              dominantColors.push(c2);
            }
          }

          if (dominantColors.length > 0) {
            const totalPixels = width * height;
            const visited = new Uint8Array(totalPixels);
            const removed = new Uint8Array(totalPixels);
            const queue = new Int32Array(totalPixels);
            let head = 0;
            let tail = 0;

            const HARD_TOLERANCE = 42;
            const SOFT_TOLERANCE = 66;

            const minDistToBg = (idx4: number): number => {
              const r = data[idx4];
              const g = data[idx4 + 1];
              const b = data[idx4 + 2];
              let best = 999;
              for (const [br, bg, bb] of dominantColors) {
                const d = colorDist(r, g, b, br, bg, bb);
                if (d < best) best = d;
              }
              return best;
            };

            const trySeed = (x: number, y: number) => {
              const p = y * width + x;
              if (visited[p]) return;
              const idx4 = p * 4;
              if (data[idx4 + 3] < 24 || minDistToBg(idx4) <= HARD_TOLERANCE) {
                visited[p] = 1;
                queue[tail++] = p;
              }
            };

            for (let x = 0; x < width; x++) {
              trySeed(x, 0);
              if (height > 1) trySeed(x, height - 1);
            }
            for (let y = 1; y < height - 1; y++) {
              trySeed(0, y);
              if (width > 1) trySeed(width - 1, y);
            }

            let removedCount = 0;
            while (head < tail) {
              const p = queue[head++];
              removed[p] = 1;
              removedCount += 1;
              const idx4 = p * 4;
              data[idx4 + 3] = 0;

              const x = p % width;
              const y = (p - x) / width;

              // 4-neighbor BFS flood fill
              const neighbors: number[] = [];
              if (x > 0) neighbors.push(p - 1);
              if (x < width - 1) neighbors.push(p + 1);
              if (y > 0) neighbors.push(p - width);
              if (y < height - 1) neighbors.push(p + width);

              for (const np of neighbors) {
                if (visited[np]) continue;
                const nIdx4 = np * 4;
                const dist = minDistToBg(nIdx4);
                if (data[nIdx4 + 3] < 24 || dist <= HARD_TOLERANCE) {
                  visited[np] = 1;
                  queue[tail++] = np;
                }
              }
            }

            // Safety check: if flood fill accidentally erased > 96% of pixels (e.g. blank solid image), undo
            if (removedCount > totalPixels * 0.96) {
              ctx.clearRect(0, 0, width, height);
              ctx.drawImage(img, 0, 0, width, height);
            } else if (removedCount > 0) {
              // Remove tiny enclosed background holes (e.g., inside letters O/P/A/e) that closely match primary bg
              const primaryBg = dominantColors[0];
              const isNeutralSolidBg =
                Math.max(primaryBg[0], primaryBg[1], primaryBg[2]) -
                  Math.min(primaryBg[0], primaryBg[1], primaryBg[2]) <=
                  22 &&
                (primaryBg[0] >= 232 || primaryBg[0] <= 26);

              if (isNeutralSolidBg && removedCount > totalPixels * 0.12) {
                for (let p = 0; p < totalPixels; p++) {
                  if (removed[p]) continue;
                  const idx4 = p * 4;
                  const d = colorDist(
                    data[idx4],
                    data[idx4 + 1],
                    data[idx4 + 2],
                    primaryBg[0],
                    primaryBg[1],
                    primaryBg[2]
                  );
                  if (d <= 18) {
                    removed[p] = 1;
                    data[idx4 + 3] = 0;
                  }
                }
              }

              // Soft anti-aliased edge feathering for 1-2px halo around removed background
              for (let y = 0; y < height; y++) {
                for (let x = 0; x < width; x++) {
                  const p = y * width + x;
                  if (removed[p]) continue;
                  const touchesRemoved =
                    (x > 0 && removed[p - 1]) ||
                    (x < width - 1 && removed[p + 1]) ||
                    (y > 0 && removed[p - width]) ||
                    (y < height - 1 && removed[p + width]);
                  if (!touchesRemoved) continue;
                  const idx4 = p * 4;
                  const d = minDistToBg(idx4);
                  if (d < SOFT_TOLERANCE) {
                    const ratio = Math.max(
                      0,
                      Math.min(1, (d - HARD_TOLERANCE * 0.75) / (SOFT_TOLERANCE - HARD_TOLERANCE * 0.75))
                    );
                    data[idx4 + 3] = Math.round(data[idx4 + 3] * ratio);
                  }
                }
              }

              ctx.putImageData(imageData, 0, 0);
            }
          }
        }

        // Auto-trim transparent margin leaving balanced 5% padding
        const finalData = ctx.getImageData(0, 0, width, height).data;
        let minX = width;
        let minY = height;
        let maxX = -1;
        let maxY = -1;
        for (let y = 0; y < height; y++) {
          for (let x = 0; x < width; x++) {
            const alpha = finalData[(y * width + x) * 4 + 3];
            if (alpha > 16) {
              if (x < minX) minX = x;
              if (x > maxX) maxX = x;
              if (y < minY) minY = y;
              if (y > maxY) maxY = y;
            }
          }
        }

        if (maxX > minX && maxY > minY) {
          const contentW = maxX - minX + 1;
          const contentH = maxY - minY + 1;
          const pad = Math.max(4, Math.round(Math.max(contentW, contentH) * 0.05));
          const outW = contentW + pad * 2;
          const outH = contentH + pad * 2;
          const outCanvas = document.createElement('canvas');
          outCanvas.width = outW;
          outCanvas.height = outH;
          const outCtx = outCanvas.getContext('2d');
          if (outCtx) {
            outCtx.clearRect(0, 0, outW, outH);
            outCtx.drawImage(
              canvas,
              minX,
              minY,
              contentW,
              contentH,
              pad,
              pad,
              contentW,
              contentH
            );
            resolve(outCanvas.toDataURL('image/png'));
            return;
          }
        }

        resolve(canvas.toDataURL('image/png'));
      };
      img.src = rawDataUrl;
    };
    reader.readAsDataURL(file);
  });
}

export interface ProcessedStoreBannerResult {
  dataUrl: string;
  width: number;
  height: number;
  originalWidth: number;
  originalHeight: number;
}

/**
 * Store Banner Validator & High-Res 1700x400 Cropper:
 * - Rejects images smaller than 1700 x 400 px (prevents blurry/chat-compressed images).
 * - Cleanly center-crops and scales Full HD - 4K images to exact 1700 x 400 px.
 */
export function processStoreBannerFileToDataUrl(
  file: File
): Promise<ProcessedStoreBannerResult> {
  return new Promise((resolve, reject) => {
    const allowedMime = [
      'image/png',
      'image/jpeg',
      'image/jpg',
      'image/webp',
    ];
    if (!allowedMime.includes(file.type.toLowerCase())) {
      reject(
        new Error(
          'รองรับเฉพาะไฟล์รูปภาพความคมชัดสูง PNG, JPG หรือ WEBP เท่านั้น / ຮອງຮັບສະເພາະ PNG, JPG, WEBP'
        )
      );
      return;
    }
    if (file.size > 20 * 1024 * 1024) {
      reject(new Error('ขนาดไฟล์แบนเนอร์ต้องไม่เกิน 20 MB / ຂະໜາດໄຟລ໌ຕ້ອງບໍ່ເກີນ 20 MB'));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('ไม่สามารถอ่านไฟล์รูปภาพแบนเนอร์ได้'));
    reader.onload = () => {
      const rawDataUrl = String(reader.result || '');
      const img = new Image();
      img.onerror = () => reject(new Error('ไฟล์รูปภาพแบนเนอร์ไม่ถูกต้อง'));
      img.onload = () => {
        const origW = img.naturalWidth || img.width;
        const origH = img.naturalHeight || img.height;

        if (origW < STORE_BANNER_MIN_WIDTH || origH < STORE_BANNER_MIN_HEIGHT) {
          reject(
            new Error(
              `รูปภาพมีขนาดเล็กเกินไป (${origW} × ${origH} px) — ต้องมีขนาดอย่างน้อย ${STORE_BANNER_MIN_WIDTH} × ${STORE_BANNER_MIN_HEIGHT} px ขึ้นไป เพื่อป้องกันภาพแตก (ห้ามใช้รูปที่ถูกบีบอัดจากแชท) · ຮູບພາບນ້ອຍເກີນໄປ (${origW}×${origH}px) ຕ້ອງມີຂະໜາດ ${STORE_BANNER_MIN_WIDTH}×${STORE_BANNER_MIN_HEIGHT}px ຂຶ້ນໄປ`
            )
          );
          return;
        }

        const targetW = STORE_BANNER_RECOMMENDED_WIDTH;
        const targetH = STORE_BANNER_RECOMMENDED_HEIGHT;
        const targetRatio = targetW / targetH;
        const srcRatio = origW / origH;

        let sx = 0;
        let sy = 0;
        let sw = origW;
        let sh = origH;

        if (srcRatio > targetRatio) {
          // Source is wider than 17:4 -> center-crop horizontally
          sw = Math.round(origH * targetRatio);
          sx = Math.round((origW - sw) / 2);
        } else if (srcRatio < targetRatio) {
          // Source is taller than 17:4 -> center-crop vertically
          sh = Math.round(origW / targetRatio);
          sy = Math.round((origH - sh) / 2);
        }

        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('ไม่สามารถประมวลผลรูปแบนเนอร์ได้'));
          return;
        }

        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.fillStyle = '#0B1629';
        ctx.fillRect(0, 0, targetW, targetH);
        ctx.drawImage(img, sx, sy, sw, sh, 0, 0, targetW, targetH);

        // Adaptive quality to keep data URL crisp yet within backend media limits
        let quality = 0.88;
        let dataUrl = canvas.toDataURL('image/jpeg', quality);
        while (dataUrl.length > 440_000 && quality > 0.65) {
          quality -= 0.06;
          dataUrl = canvas.toDataURL('image/jpeg', quality);
        }

        resolve({
          dataUrl,
          width: targetW,
          height: targetH,
          originalWidth: origW,
          originalHeight: origH,
        });
      };
      img.src = rawDataUrl;
    };
    reader.readAsDataURL(file);
  });
}
