/** Minimal shape of the authenticated Admin GraphQL client we use. */
export interface AdminGraphql {
  graphql(query: string, options?: { variables?: Record<string, unknown> }): Promise<Response>;
}

export class GraphqlError extends Error {
  constructor(public errors: unknown) {
    super(`GraphQL error: ${JSON.stringify(errors).slice(0, 500)}`);
  }
}

/** Runs a query and returns `data`, throwing on top-level GraphQL errors. */
export async function gql<T>(admin: AdminGraphql, query: string, variables?: Record<string, unknown>): Promise<T> {
  const res = await admin.graphql(query, variables ? { variables } : undefined);
  const json = (await res.json()) as { data?: T; errors?: unknown };
  if (json.errors) throw new GraphqlError(json.errors);
  return json.data as T;
}

/** Throws on mutation userErrors. */
export function assertNoUserErrors(errors: { field?: string[] | null; message: string }[] | undefined, what: string) {
  if (errors?.length) throw new Error(`${what}: ${errors.map((e) => e.message).join("; ")}`);
}
