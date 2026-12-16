import { readFile, rename } from 'node:fs/promises'
import { join } from 'node:path'
import { encodeFilm } from './film.mjs'

const [folder, output] = process.argv.slice(2)
if (!folder || !output) throw new Error('Pass a raw capture folder and an output WebM path.')
const { duration, frames } = JSON.parse(await readFile(join(folder, 'frames.json'), 'utf8'))
if (frames.length < 2 || !Number.isFinite(duration) || duration < 1000) throw new Error('Capture has no complete time range.')
const rate = 20
const aligned = []
let index = 0
let loadedIndex = -1
let current
for (let i = 0; i < Math.round(duration * rate / 1000); i++) {
  while (index + 1 < frames.length && frames[index + 1].ms <= i * 1000 / rate) index++
  if (index !== loadedIndex) {
    current = await readFile(join(folder, frames[index].name))
    loadedIndex = index
  }
  aligned.push(current)
}
const temporary = output + '.tmp.webm'
await encodeFilm(aligned, temporary, duration)
await rename(temporary, output)
console.log(JSON.stringify({ duration, sourceFrames: frames.length, encodedFrames: aligned.length, rate }))
