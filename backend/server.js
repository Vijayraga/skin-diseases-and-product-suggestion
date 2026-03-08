const express = require('express');
const cors = require('cors'); 
const multer = require('multer');
const { spawn } = require('child_process');
const axios = require('axios');
const path = require('path');
const fs = require('fs');
require('dotenv').config();

// 1. INITIALIZE APP FIRST
const app = express();

// 2. NOW USE MIDDLEWARE
app.use(cors());
app.use(express.json());

console.log("🔑 API Key Loaded:", process.env.GEMINI_API_KEY ? "YES (Starts with " + process.env.GEMINI_API_KEY.substring(0, 5) + ")" : "NO - IT IS UNDEFINED");

const upload = multer({ dest: 'uploads/' });

// Ensure uploads folder exists
if (!fs.existsSync('uploads')) {
    fs.mkdirSync('uploads');
}

async function getGeminiAdvice(disease, retries = 3) {
    const API_KEY = process.env.GEMINI_API_KEY;
    
    // ✅ FIXED: Correct Model ID and added the key variable to the URL
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.1-flash-lite-preview:generateContent?key=${API_KEY}`;

    for (let i = 0; i < retries; i++) {
        try {
            const response = await axios.post(url, {
                contents: [{ 
                    role: "user", 
                    parts: [{ 
                        text: `The diagnostic system has detected a potential '${disease}'. 
                        1. Provide 3 clinical-grade skincare management tips.
                        2. Provide a table of standard active ingredients with these columns:
                           | Ingredient | Usage Duration | Clinical Purpose |
                        3. Tone: Formal medical report.
                        4. Include a disclaimer: 'AI-generated reference, not a prescription.'` 
                    }] 
                }]
            });
            
            const parts = response.data.candidates[0].content.parts;
            return parts.map(p => p.text).join(" ").trim();

        } catch (e) {
            // Handle specific 404 (wrong model name) immediately
            if (e.response && e.response.status === 404) {
                console.error("❌ Model not found. Ensure you are using 'gemini-3.1-flash-lite-preview'.");
                return "Internal Error: Model configuration mismatch.";
            }
            // Handle 503 (Google busy)
            if (e.response && e.response.status === 503 && i < retries - 1) {
                console.log(`🔄 Google busy (Attempt ${i+1}). Retrying...`);
                await new Promise(res => setTimeout(res, 2000));
                continue;
            }
            console.error("❌ Gemini API Error:", e.response ? e.response.data : e.message);
            return "Advice currently unavailable. Consult a dermatologist.";
        }
    }
}
app.post('/analyze', upload.single('image'), (req, res) => {
    console.log("📸 Image received for analysis...");
    if (!req.file) return res.status(400).send('No image uploaded.');

    // Note: If you are on Mac/Linux, you might need 'python3' instead of 'python'
    const pythonProcess = spawn('python', ['predict.py', req.file.path]);
    let result = "";

    pythonProcess.stdout.on('data', (data) => { result += data.toString(); });

    pythonProcess.on('close', async (code) => {
        if (code !== 0) {
            console.error("❌ Python Script Error Code:", code);
            return res.status(500).send("AI Diagnostic Module Error");
        }
        
        const diseaseName = result.trim();
        console.log(`🔍 Python Model Result: ${diseaseName}`);

        const advice = await getGeminiAdvice(diseaseName);
        
        res.json({ 
            disease: diseaseName, 
            recommendation: advice 
        });
        
        console.log("✅ Analysis Complete!");
        
        // Optional: Delete the file after analysis to save space
        fs.unlinkSync(req.file.path);
    });
});

app.listen(5000, () => {
    console.log('🚀 SUCCESS: Clinical Analysis Server is active on port 5000');
}).on('error', (err) => {
    console.log('❌ CRITICAL ERROR:', err.message);
});