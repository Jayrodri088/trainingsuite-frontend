import type { QueryClient, QueryKey } from "@tanstack/react-query";

export interface OptimisticContext {
  snapshot: [QueryKey, unknown][];
}

/**
 * Mutation callbacks that show the result before the server answers.
 * Only for reversible, low-stakes, idempotent actions; never payment, enrolment or credentials.
 * Every query whose key starts with `queryKey` is updated, restored on error, and re-fetched on settle.
 */
export function optimistic<TVars, TData = unknown>(
  queryClient: QueryClient,
  queryKey: QueryKey,
  update: (old: TData, vars: TVars) => TData
) {
  return {
    onMutate: async (vars: TVars): Promise<OptimisticContext> => {
      await queryClient.cancelQueries({ queryKey });
      const snapshot = queryClient.getQueriesData<TData>({ queryKey });
      queryClient.setQueriesData<TData>({ queryKey }, (old) => (old === undefined ? old : update(old, vars)));
      return { snapshot };
    },
    onError: (_error: unknown, _vars: TVars, context: OptimisticContext | undefined) => {
      context?.snapshot.forEach(([key, data]) => queryClient.setQueryData(key, data));
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey }),
  };
}
