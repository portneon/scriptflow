// @ts-nocheck
// ---------------------------------------------------------------- //
//                     SCRIPTFLOW GEMINI AI INTERFACE               //
// ---------------------------------------------------------------- //
// Sends Fountain screenplay content to backend server to process Gemini API localization
export async function localizeScreenplay(apiKey, country, fountainText) {
    if (!apiKey) {
        throw new Error("Please enter your Gemini API Key.");
    }
    if (!fountainText) {
        throw new Error("The screenplay is empty.");
    }
    // Call our backend proxy server instead of hitting Google directly
    const response = await fetch('/api/ai/localize', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({ apiKey, country, fountainText })
    });
    const responseData = await response.json();
    if (!response.ok) {
        throw new Error(responseData.error || "Failed to process screenplay via backend Gemini helper.");
    }
    return responseData.text;
}
