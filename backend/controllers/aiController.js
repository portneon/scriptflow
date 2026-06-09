// @ts-nocheck
import { logEvent } from '../utils/logger.js';
import { AI_MESSAGES } from '../constants/messages.js';
export const aiController = {
    async localize(req, res, readBody, sendJson) {
        try {
            const body = await readBody();
            const payload = JSON.parse(body);
            const { apiKey, country, fountainText } = payload;
            if (!apiKey || !fountainText) {
                sendJson(400, { error: AI_MESSAGES.MISSING_PARAMS });
                return;
            }
            const modelName = 'gemini-2.5-flash';
            // Log Gemini call start
            logEvent('info', 'GEMINI_CALL_START', 'Sending request to Gemini API to localize action lines', {
                country,
                textLength: fountainText.length,
                model: modelName
            });
            const startTime = Date.now();
            let countryPrompt = "";
            if (country === "India") {
                countryPrompt = "clean up Indian English grammar, syntax, and formatting styling into professional international screenplay English. Fix any Hinglish descriptions or awkward phrasing into official Hollywood script terminology.";
            }
            else {
                countryPrompt = "improve screenplay formatting, grammar, and syntax into standard official screenplay English.";
            }
            const systemInstruction = `You are an expert Hollywood screenplay doctor.
Your task is to rewrite the screenplay text provided to ${countryPrompt}

CRITICAL DIRECTIVES:
1. Do NOT change, translate, or modify the character dialogues or parenthetical instructions under any circumstances! Leave all dialogue block contents exactly 100% as they are written.
2. Only rewrite the ACTION descriptions, SCENE HEADINGS, and TRANSITIONS to be in highly polished, professional screenplay English.
3. Keep the Fountain markup format intact (e.g., character names capitalized on a line before dialogue, parentheticals in brackets, scene headings starting with INT. or EXT., transitions ending in TO:).
4. Return ONLY the final rewritten screenplay in standard Fountain text format.
5. Do NOT wrap the code in markdown blocks like \`\`\`fountain or \`\`\`txt. Start directly with the screenplay text. Do not write any explanations, greetings, or notes.`;
            const requestBody = {
                contents: [
                    {
                        parts: [
                            {
                                text: `${systemInstruction}\n\nHere is the screenplay to process:\n\n${fountainText}`
                            }
                        ]
                    }
                ],
                generationConfig: {
                    temperature: 0.2,
                    topP: 0.95
                }
            };
            const googleUrl = `https://generativelanguage.googleapis.com/v1/models/${modelName}:generateContent?key=${apiKey}`;
            const response = await fetch(googleUrl, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(requestBody)
            });
            const duration = Date.now() - startTime;
            const responseData = await response.json();
            if (!response.ok) {
                let errorMsg = responseData.error?.message || "Failed to call Gemini API.";
                logEvent('error', 'GEMINI_CALL_ERROR', `Gemini API call failed: ${errorMsg}`, {
                    durationMs: duration,
                    status: response.status,
                    error: errorMsg
                });
                sendJson(response.status, { error: errorMsg });
                return;
            }
            const outputText = responseData.candidates?.[0]?.content?.parts?.[0]?.text;
            if (!outputText) {
                logEvent('error', 'GEMINI_CALL_ERROR', AI_MESSAGES.NO_RESPONSE, { durationMs: duration });
                sendJson(500, { error: AI_MESSAGES.NO_RESPONSE });
                return;
            }
            let cleanedOutput = outputText.trim();
            if (cleanedOutput.startsWith("```")) {
                cleanedOutput = cleanedOutput.replace(/^```[a-zA-Z]*\n/, "");
                cleanedOutput = cleanedOutput.replace(/\n```$/, "");
            }
            logEvent('info', 'GEMINI_CALL_SUCCESS', `Gemini API call succeeded in ${duration}ms`, {
                durationMs: duration,
                responseSize: cleanedOutput.length
            });
            sendJson(200, { success: true, text: cleanedOutput });
        }
        catch (err) {
            logEvent('error', 'GEMINI_CALL_ERROR', `Unhandled error: ${err.message}`, { error: err.message });
            sendJson(500, { error: err.message });
        }
    }
};
