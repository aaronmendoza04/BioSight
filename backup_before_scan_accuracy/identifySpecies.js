export async function identifySpecies(base64Image, base64Audio = null, scanType = 'species') {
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

    const response = await fetch(`${baseUrl}/api/scan`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ image: base64Image, audio: base64Audio, scanType }),
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();
    return data;

  } catch (error) {
    console.error("Fetch error:", error);
    return { error: "Network error. The AI servers might be busy, or your connection dropped. 🌿" };
  }
}