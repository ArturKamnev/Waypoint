export class ProjectStateError extends Error {
  constructor(message: string) {
    super(message)
    this.name = "ProjectStateError"
  }
}
