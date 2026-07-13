import type { AiProvider, AiProviderRequest, AiProviderResponse } from "./provider"

export type MockAiProviderHandler = (request: AiProviderRequest) => Promise<AiProviderResponse>

export class MockAiProvider implements AiProvider {
  readonly calls: AiProviderRequest[] = []

  constructor(
    readonly name: string,
    private readonly handler: MockAiProviderHandler,
  ) {}

  async complete(request: AiProviderRequest): Promise<AiProviderResponse> {
    this.calls.push(request)
    return this.handler(request)
  }
}
