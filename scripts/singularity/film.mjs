import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { Readable } from 'node:stream'
import { pipeline } from 'node:stream/promises'

export async function encodeFilm(frames, output, durationMs, audioPath) {
  const fps = Math.max(1, Math.round(1000 * frames.length / durationMs))
  const ffmpeg = spawn('ffmpeg', ['-y', '-hide_banner', '-loglevel', 'error',
    '-f', 'image2pipe', '-framerate', String(fps), '-vcodec', 'mjpeg', '-i', '-',
    ...(audioPath ? ['-fflags', '+discardcorrupt', '-i', audioPath, '-c:a', 'libvorbis', '-q:a', '5',
      '-af', 'asetpts=N/SR/TB,apad', '-shortest'] : []),
    '-c:v', 'libvpx-vp9', '-deadline', 'realtime', '-cpu-used', '7', '-row-mt', '1', '-threads', '3', '-pix_fmt', 'yuv420p', '-crf', '32', '-b:v', '2200k', output],
  { stdio: ['pipe', 'inherit', 'inherit'] })
  const [[code]] = await Promise.all([once(ffmpeg, 'exit'), pipeline(Readable.from(frames), ffmpeg.stdin)])
  if (code !== 0) throw new Error(`FFmpeg exited with ${code}`)
}
