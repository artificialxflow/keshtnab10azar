import fs from 'node:fs';
import path from 'node:path';
import https from 'node:https';

const FONTS_DIR = path.join(process.cwd(), 'public', 'fonts');

const FONT_FILES = [
  {
    filename: 'Shabnam-Regular.woff2',
    url: 'https://raw.githubusercontent.com/rastikerdar/shabnam-font/master/dist/Shabnam.woff2',
  },
  {
    filename: 'Shabnam-Medium.woff2',
    url: 'https://raw.githubusercontent.com/rastikerdar/shabnam-font/master/dist/Shabnam-Medium.woff2',
  },
  {
    filename: 'Shabnam-Bold.woff2',
    url: 'https://raw.githubusercontent.com/rastikerdar/shabnam-font/master/dist/Shabnam-Bold.woff2',
  },
];

function downloadFile(url, dest, redirects = 0) {
  return new Promise((resolve, reject) => {
    if (redirects > 5) {
      reject(new Error('Too many redirects'));
      return;
    }

    const req = https.get(url, { timeout: 12000 }, (res) => {
      if (
        res.statusCode &&
        res.statusCode >= 300 &&
        res.statusCode < 400 &&
        res.headers.location
      ) {
        res.resume();
        resolve(downloadFile(res.headers.location, dest, redirects + 1));
        return;
      }

      if (res.statusCode !== 200) {
        res.resume();
        reject(new Error(`HTTP ${res.statusCode} for ${url}`));
        return;
      }

      const tempDest = `${dest}.tmp`;
      const fileStream = fs.createWriteStream(tempDest);
      res.pipe(fileStream);

      fileStream.on('finish', () => {
        fileStream.close(() => {
          fs.renameSync(tempDest, dest);
          resolve(true);
        });
      });

      fileStream.on('error', (err) => {
        try {
          if (fs.existsSync(tempDest)) fs.unlinkSync(tempDest);
        } catch {
          // ignore cleanup error
        }
        reject(err);
      });
    });

    req.on('timeout', () => {
      req.destroy(new Error('Request timed out'));
    });

    req.on('error', (err) => {
      reject(err);
    });
  });
}

async function main() {
  try {
    fs.mkdirSync(FONTS_DIR, { recursive: true });
  } catch (err) {
    console.warn('[setup-fonts] Unable to create public/fonts:', err?.message || err);
    return;
  }

  for (const font of FONT_FILES) {
    const destPath = path.join(FONTS_DIR, font.filename);
    if (fs.existsSync(destPath) && fs.statSync(destPath).size > 1000) {
      continue;
    }

    try {
      await downloadFile(font.url, destPath);
      console.log(`[setup-fonts] Downloaded ${font.filename}`);
    } catch (err) {
      console.warn(
        `[setup-fonts] Offline or unreachable while fetching ${font.filename} (${err?.message || err}). Continuing build safely.`
      );
    }
  }
}

main();
