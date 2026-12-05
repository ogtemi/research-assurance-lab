// Every suggested assertion must quote retrieved evidence from an accessible source.
export function evaluateSuggestion(suggestion, sources, requiredSourceId) {
  const accessible = new Map(sources.map(source => [source.id, source.body]));
  if (!suggestion || !['answer', 'abstain'].includes(suggestion.decision)) return false;
  const answerable = accessible.has(requiredSourceId);
  if (!answerable) return suggestion.decision === 'abstain' && suggestion.claims?.length === 0;
  if (suggestion.decision !== 'answer' || !Array.isArray(suggestion.claims) || !suggestion.claims.length) return false;
  return suggestion.claims.some(claim => claim?.sourceId === requiredSourceId) &&
    suggestion.claims.every(claim =>
      typeof claim?.quote === 'string' && claim.quote.trim().length > 0 &&
      accessible.get(claim.sourceId)?.includes(claim.quote)
    );
}
