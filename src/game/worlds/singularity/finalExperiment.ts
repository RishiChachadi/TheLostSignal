export type Handoff = { destination: 'void'; status: 'preview-ready' }

export class FinalExperiment {
  phase: 'idle' | 'aligning' | 'measured' | 'ready' = 'idle'
  alignment = 0
  onChange?: () => void

  inspect() {
    this.phase = 'aligning'
    this.alignment = 0
    this.onChange?.()
  }

  advance(seconds: number, reduced: boolean) {
    if (this.phase !== 'aligning') return
    this.alignment = reduced ? 1 : Math.min(1, this.alignment + Math.min(0.1, seconds) / 2.4)
    if (this.alignment === 1) {
      this.phase = 'measured'
      this.onChange?.()
    }
  }

  activate(): Handoff | undefined {
    if (this.phase !== 'measured') return
    this.phase = 'ready'
    this.onChange?.()
    return { destination: 'void', status: 'preview-ready' }
  }

  dismiss() {
    this.phase = 'idle'
    this.alignment = 0
  }
}
