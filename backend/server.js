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
    // Updated March 2026: Using latest flash-preview ID
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3-flash-preview:generateContent?key=${API_KEY}`;

    for (let i = 0; i < retries; i++) {
        try {
            const response = await axios.post(url, {
                contents: [{ 
                    role: "user", 
                    parts: [{ 
                        text: `The diagnostic system has detected a potential '${disease}'. Provide 3 clinical-grade skincare management tips. Focus on observation, UV protection, and professional consultation. Keep the tone formal and medical.` 
                    }] 
                }]
            });
            
            // Joining all parts in case the AI provides a disclaimer separately
            const parts = response.data.candidates[0].content.parts;
            return parts.map(p => p.text).join(" ").trim();

        } catch (e) {
            // Handle 503 Overload (High demand in 2026)
            if (e.response && e.response.status === 503 && i < retries - 1) {
                console.log(`🔄 Google busy (Attempt ${i+1}/${retries}). Retrying in 2s...`);
                await new Promise(res => setTimeout(res, 2000));
                continue;
            }
            console.error("❌ Gemini API Error:", e.response ? JSON.stringify(e.response.data.error) : e.message);
            return "Clinical advice is currently unavailable. Please consult a board-certified dermatologist for a formal evaluation.";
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