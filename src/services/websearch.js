export async function webSearchFallback(query) {
  try {
    const url = `https://api.duckduckgo.com/?q=${encodeURIComponent(query)}&format=json&no_html=1&skip_disambig=1`;
    const response = await fetch(url, { method: 'GET' });

    if (!response.ok) {
      throw new Error(`Web search failed with status ${response.status}`);
    }

    const payload = await response.json();
    const pieces = [];

    if (payload.AbstractText) {
      pieces.push(payload.AbstractText.trim());
    }

    if (Array.isArray(payload.RelatedTopics)) {
      const topics = payload.RelatedTopics
        .filter(item => item.Text)
        .slice(0, 4)
        .map(item => item.Text.trim());
      if (topics.length) {
        pieces.push('Related web search highlights: ' + topics.join(' | '));
      }
    }

    if (Array.isArray(payload.Results) && payload.Results.length) {
      const results = payload.Results.slice(0, 3).map(item => item.Text?.trim()).filter(Boolean);
      if (results.length) {
        pieces.push('Search results: ' + results.join(' | '));
      }
    }

    const summary = pieces.join('\n\n').trim();
    return summary || 'No useful web search summary available.';
  } catch (error) {
    console.error('❌ Web search fallback error:', error);
    return null;
  }
}
