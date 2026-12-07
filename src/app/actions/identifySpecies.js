export async function identifySpecies(
  base64Image,
  base64Audio = null,
  scanType = 'species',
  context = {}
) {
  let timeoutId = null;

  try {
    // 1. Bulletproof Android check that bypasses the PWA Service Worker trap
    let baseUrl = '';
    if (typeof window !== 'undefined') {
      // Capacitor on Android runs on localhost with an empty port. Local dev uses port 3000.
      if (window.location.hostname === 'localhost' && window.location.port === '') {
        // IMPORTANT: Verify this is your exact live Vercel URL!
        baseUrl = 'https://biosight-psi-beryl.vercel.app';
      }
    }

    const controller = new AbortController();
    timeoutId = setTimeout(() => controller.abort(), 60000);

    const response = await fetch(`${baseUrl}/api/scan`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        image: base64Image,
        audio: base64Audio,
        scanType,
        location: context.location || null,
        notes: context.notes || null,
      }),
      signal: controller.signal,
    });

    let data = null;
    try {
      data = await response.json();
    } catch {
      data = null;
    }

    if (!response.ok) {
      // Prefer the API's structured error so the scanner can show a useful
      // message (quota, busy, invalid image) instead of treating it as a
      // network failure and saving the photo to the Offline Vault.
      if (data?.error) return data;

      return {
        error: `The scan failed (${response.status}). Please try again.`,
        code: 'HTTP_ERROR',
      };
    }

    return data;
  } catch (error) {
    if (error?.name === 'AbortError') {
      return {
        error:
          'The scan took too long. Please try again, or save this photo to the Offline Vault.',
        code: 'TIMEOUT',
      };
    }

    console.error('Fetch error:', error);
    return {
      error:
        'Network error. The AI servers might be busy, or your connection dropped. 🌿',
      code: 'NETWORK',
    };
  } finally {
    if (timeoutId) clearTimeout(timeoutId);
  }
}
