import { spawn } from 'node:child_process'
import { once } from 'node:events'

export async function encodeFilm(frames, output, durationMs) {
  const fps = Math.max(1, Math.round(1000 * frames.length / durationMs))
  const ffmpeg = spawn('ffmpeg', ['-y', '-hide_banner', '-loglevel', 'error',
    '-f', 'image2pipe', '-framerate', String(fps), '-vcodec', 'mjpeg', '-i', '-',
    '-c:v', 'libvpx-vp9', '-deadline', 'realtime', '-cpu-used', '7', '-row-mt', '1', '-threads', '3', '-pix_fmt', 'yuv420p', '-crf', '32', '-b:v', '2200k', output],
  { stdio: ['pipe', 'inherit', 'inherit'] })
  const finished = once(ffmpeg, 'exit')
  ffmpeg.stdin.end(Buffer.concat(frames))
  const [code] = await finished
  if (code !== 0) throw new Error(`FFmpeg exited with ${code}`)
}
