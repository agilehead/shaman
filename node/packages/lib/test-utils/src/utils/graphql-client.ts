export function gql(strings: TemplateStringsArray, ...values: unknown[]): string {
  let out = "";
  for (let i = 0; i < strings.length; i++) {
    out += strings[i] ?? "";
    if (i < values.length) out += String(values[i]);
  }
  return out;
}

export class GraphQLClient {
  private readonly endpoint: string;
  private readonly headers: Record<string, string>;

  public constructor(endpoint: string, headers: Record<string, string> = {}) {
    this.endpoint = endpoint;
    this.headers = headers;
  }

  public async request<T = unknown>(
    query: string,
    variables?: Record<string, unknown>,
    parse?: (data: unknown) => T
  ): Promise<{ data: T }> {
    const response = await fetch(this.endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...this.headers,
      },
      body: JSON.stringify({ query, variables }),
    });

    const json = (await response.json()) as { data?: unknown; errors?: unknown };
    if (!response.ok || json.data === undefined) {
      throw new Error(`GraphQL request failed: ${JSON.stringify(json.errors ?? json)}`);
    }
    return { data: parse !== undefined ? parse(json.data) : (json.data as T) };
  }
}
