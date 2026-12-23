/** Vapor keeps what it has read when a pane is created, and runs the hooks once in any case. */
export default function isPersisted(destroyed: boolean, _active: boolean) {
  return !destroyed
}
