import { Component, type ReactNode } from 'react'

export class GraphicsBoundary extends Component<{ onFailure: () => void; children: ReactNode }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  componentDidCatch() {
    this.props.onFailure()
  }

  render() {
    return this.state.failed ? null : this.props.children
  }
}
