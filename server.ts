import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const IMAGE_EXT_RE = /\.(jpe?g|png|webp|gif|bmp|avif|heic)$/i;
const VIDEO_EXT_RE = /\.(mp4|webm|mov|m4v|mkv|ogv|avi)$/i;

function decodeHtmlEntities(str: string): string {
  return str
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#x27;/g, "'");
}

function isValidDriveId(id: string): boolean {
  return /^[a-zA-Z0-9_-]{10,80}$/.test(id);
}

async function listPublicDriveFolder(folderId: string) {
  const url = `https://drive.google.com/embeddedfolderview?id=${encodeURIComponent(folderId)}#list`;
  const resp = await fetch(url, {
    headers: {
      'User-Agent':
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
    },
  });

  if (resp.status === 401 || resp.status === 403) {
    throw Object.assign(new Error('La carpeta es privada y requiere iniciar sesión con Google.'), {
      statusCode: 403,
    });
  }
  if (!resp.ok) {
    throw Object.assign(new Error(`Google Drive respondió con estado ${resp.status}.`), {
      statusCode: resp.status,
    });
  }

  const html = await resp.text();
  if (
    html.includes('ServiceLogin') ||
    html.includes('accounts.google.com/v3/signin') ||
    html.includes('Request access')
  ) {
    throw Object.assign(new Error('Esta carpeta es privada. Conecta tu cuenta de Google.'), {
      statusCode: 403,
    });
  }

  const photos: Array<{ id: string; name: string; mimeType: string }> = [];
  const videos: Array<{ id: string; name: string; mimeType: string }> = [];
  const seen = new Set<string>();

  // Parse entries from Google Drive embeddedfolderview HTML
  const entryRegex =
    /<div class="flip-entry" id="entry-([a-zA-Z0-9_-]+)"[\s\S]*?<div class="flip-entry-title">([\s\S]*?)<\/div>/g;
  let match: RegExpExecArray | null;
  while ((match = entryRegex.exec(html)) !== null) {
    const id = match[1];
    const name = decodeHtmlEntities(match[2].replace(/<[^>]+>/g, '').trim());
    if (!id || seen.has(id)) continue;
    seen.add(id);

    if (VIDEO_EXT_RE.test(name)) {
      videos.push({ id, name, mimeType: 'video/mp4' });
    } else if (IMAGE_EXT_RE.test(name)) {
      photos.push({ id, name, mimeType: 'image/jpeg' });
    }
  }

  // Fallback pattern if Drive changes entry markup
  if (photos.length === 0 && videos.length === 0) {
    const linkRegex =
      /href="https:\/\/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)\/view[^"]*"[^>]*>([\s\S]*?)<\/a>/g;
    while ((match = linkRegex.exec(html)) !== null) {
      const id = match[1];
      const name = decodeHtmlEntities(match[2].replace(/<[^>]+>/g, '').trim());
      if (!id || !name || seen.has(id)) continue;
      seen.add(id);
      if (VIDEO_EXT_RE.test(name)) {
        videos.push({ id, name, mimeType: 'video/mp4' });
      } else if (IMAGE_EXT_RE.test(name)) {
        photos.push({ id, name, mimeType: 'image/jpeg' });
      }
    }
  }

  return { photos, videos };
}

async function listAuthenticatedDriveFolder(folderId: string, bearerToken: string) {
  const photos: Array<{ id: string; name: string; mimeType: string }> = [];
  const videos: Array<{ id: string; name: string; mimeType: string }> = [];
  let pageToken = '';

  do {
    const q = `'${folderId}' in parents and trashed = false`;
    const params = new URLSearchParams({
      q,
      fields: 'nextPageToken, files(id, name, mimeType)',
      pageSize: '200',
      supportsAllDrives: 'true',
      includeItemsFromAllDrives: 'true',
    });
    if (pageToken) params.set('pageToken', pageToken);

    const resp = await fetch(`https://www.googleapis.com/drive/v3/files?${params.toString()}`, {
      headers: { Authorization: `Bearer ${bearerToken}` },
    });

    if (resp.status === 401 || resp.status === 403) {
      throw Object.assign(new Error('Tu sesión de Google Drive expiró o no tiene acceso.'), {
        statusCode: 401,
      });
    }
    if (!resp.ok) {
      throw Object.assign(new Error(`Error de Drive API (${resp.status}).`), {
        statusCode: resp.status,
      });
    }

    const data = (await resp.json()) as {
      nextPageToken?: string;
      files?: Array<{ id: string; name: string; mimeType: string }>;
    };

    for (const f of data.files || []) {
      if (f.mimeType?.startsWith('image/') || IMAGE_EXT_RE.test(f.name)) {
        photos.push({ id: f.id, name: f.name, mimeType: f.mimeType || 'image/jpeg' });
      } else if (f.mimeType?.startsWith('video/') || VIDEO_EXT_RE.test(f.name)) {
        videos.push({ id: f.id, name: f.name, mimeType: f.mimeType || 'video/mp4' });
      }
    }
    pageToken = data.nextPageToken || '';
  } while (pageToken);

  return { photos, videos };
}

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT || 3000);

  app.get('/api/drive/folder/:folderId', async (req, res) => {
    const { folderId } = req.params;
    if (!isValidDriveId(folderId)) {
      res.status(400).json({ error: 'ID de carpeta de Google Drive inválido.' });
      return;
    }

    const authHeader = req.headers.authorization;
    const bearer = authHeader?.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';

    try {
      const result = bearer
        ? await listAuthenticatedDriveFolder(folderId, bearer)
        : await listPublicDriveFolder(folderId);
      res.json(result);
    } catch (err: unknown) {
      const status = (err as { statusCode?: number })?.statusCode || 500;
      const message =
        err instanceof Error ? err.message : 'No se pudo consultar la carpeta de Google Drive.';
      res.status(status).json({ error: message });
    }
  });

  app.get('/api/drive/image/:fileId', async (req, res) => {
    const { fileId } = req.params;
    if (!isValidDriveId(fileId)) {
      res.status(400).send('Invalid file ID');
      return;
    }

    const authHeader = req.headers.authorization;
    const bearer = authHeader?.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';

    try {
      let upstream: Response;
      if (bearer) {
        upstream = await fetch(
          `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?alt=media`,
          { headers: { Authorization: `Bearer ${bearer}` } }
        );
      } else {
        upstream = await fetch(`https://lh3.googleusercontent.com/d/${encodeURIComponent(fileId)}=s2048`);
        if (!upstream.ok || !upstream.headers.get('content-type')?.startsWith('image/')) {
          upstream = await fetch(
            `https://drive.google.com/uc?export=download&id=${encodeURIComponent(fileId)}`,
            { redirect: 'follow' }
          );
        }
      }

      if (upstream.status === 401 || upstream.status === 403) {
        res.status(upstream.status).json({ error: 'Acceso denegado a la imagen en Drive.' });
        return;
      }
      if (!upstream.ok) {
        res.status(upstream.status).send('Image fetch failed');
        return;
      }

      const contentType = upstream.headers.get('content-type') || 'image/jpeg';
      const buf = Buffer.from(await upstream.arrayBuffer());
      res.setHeader('Content-Type', contentType);
      res.setHeader('Cache-Control', 'public, max-age=3600');
      res.send(buf);
    } catch {
      res.status(502).send('Failed to proxy Drive image');
    }
  });

  app.get('/api/drive/thumbnail/:fileId', async (req, res) => {
    const { fileId } = req.params;
    if (!isValidDriveId(fileId)) {
      res.status(400).send('Invalid file ID');
      return;
    }
    try {
      const upstream = await fetch(
        `https://drive.google.com/thumbnail?id=${encodeURIComponent(fileId)}&sz=w800`,
        { redirect: 'follow' }
      );
      if (!upstream.ok) {
        res.status(upstream.status).end();
        return;
      }
      const contentType = upstream.headers.get('content-type') || 'image/jpeg';
      const buf = Buffer.from(await upstream.arrayBuffer());
      res.setHeader('Content-Type', contentType);
      res.setHeader('Cache-Control', 'public, max-age=3600');
      res.send(buf);
    } catch {
      res.status(502).end();
    }
  });

  app.get('/api/drive/video/:fileId', async (req, res) => {
    const { fileId } = req.params;
    if (!isValidDriveId(fileId)) {
      res.status(400).send('Invalid file ID');
      return;
    }

    const tokenParam = typeof req.query.token === 'string' ? req.query.token : '';
    const authHeader = req.headers.authorization;
    const bearer =
      tokenParam || (authHeader?.startsWith('Bearer ') ? authHeader.slice(7).trim() : '');

    try {
      const baseHeaders: Record<string, string> = {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
      };
      if (bearer) baseHeaders.Authorization = `Bearer ${bearer}`;
      if (req.headers.range) baseHeaders.Range = req.headers.range;

      const targetUrl = bearer
        ? `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?alt=media`
        : `https://drive.usercontent.google.com/download?id=${encodeURIComponent(fileId)}&export=download&confirm=t`;

      let upstream = await fetch(targetUrl, { headers: baseHeaders, redirect: 'follow' });
      let contentType = upstream.headers.get('content-type') || 'video/mp4';

      // If Drive still returns an HTML confirmation form with a uuid token, extract uuid and retry
      if (!bearer && upstream.ok && contentType.includes('text/html')) {
        const html = await upstream.text();
        const uuidMatch = html.match(/name="uuid"\s+value="([^"]+)"/);
        if (uuidMatch) {
          const retryUrl = `https://drive.usercontent.google.com/download?id=${encodeURIComponent(
            fileId
          )}&export=download&confirm=t&uuid=${encodeURIComponent(uuidMatch[1])}`;
          upstream = await fetch(retryUrl, { headers: baseHeaders, redirect: 'follow' });
          contentType = upstream.headers.get('content-type') || 'video/mp4';
        }
      }

      if (!upstream.ok || contentType.includes('text/html') || !upstream.body) {
        res.status(404).send('Video stream unavailable');
        return;
      }

      res.status(upstream.status);
      res.setHeader(
        'Content-Type',
        contentType === 'application/octet-stream' ? 'video/mp4' : contentType
      );
      const contentLength = upstream.headers.get('content-length');
      const contentRange = upstream.headers.get('content-range');
      const acceptRanges = upstream.headers.get('accept-ranges') || 'bytes';
      if (contentLength) res.setHeader('Content-Length', contentLength);
      if (contentRange) res.setHeader('Content-Range', contentRange);
      res.setHeader('Accept-Ranges', acceptRanges);
      res.setHeader('Cache-Control', 'private, max-age=600');

      const { Readable } = await import('stream');
      const nodeStream = Readable.fromWeb(
        upstream.body as unknown as import('stream/web').ReadableStream
      );

      const cleanup = () => {
        if (!nodeStream.destroyed) {
          nodeStream.destroy();
        }
      };

      res.on('close', cleanup);
      nodeStream.on('error', () => {
        cleanup();
        if (!res.headersSent) {
          res.status(502).end();
        } else {
          res.end();
        }
      });

      nodeStream.pipe(res);
    } catch {
      if (!res.headersSent) {
        res.status(502).send('Video proxy failed');
      } else {
        res.end();
      }
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.join(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Ruleta Ruxa server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
