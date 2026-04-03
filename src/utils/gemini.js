import { initializeApp } from "firebase/app";

// --- Gemini API Setup ---
// Kunci API seharusnya disuntikkan oleh environment variable, tapi kita biarkan kosong sesuai request user dulu atau setup env later
const apiKey = "";

export const callGemini = async (prompt) => {
    try {
        const response = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-09-2025:generateContent?key=${apiKey}`,
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    contents: [{ parts: [{ text: prompt }] }],
                }),
            }
        );

        if (!response.ok) {
            throw new Error(`API Error: ${response.status}`);
        }

        const data = await response.json();
        return data.candidates?.[0]?.content?.parts?.[0]?.text || "Maaf, AI tidak dapat memberikan respon saat ini.";
    } catch (error) {
        console.error("Gemini API Error:", error);
        return "Terjadi kesalahan saat memanggil AI. Silakan coba lagi.";
    }
};
