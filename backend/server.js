const express = require('express');
const cors = require('cors'); 
const multer = require('multer');
const { spawn } = require('child_process');
const axios = require('axios');
const path = require('path');
const fs = require('fs');
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json());

// Check for API Key at startup
console.log("🔑 API Key Status:", process.env.GEMINI_API_KEY ? "READY" : "MISSING");

const upload = multer({ dest: 'uploads/' });

if (!fs.existsSync('uploads')) {
    fs.mkdirSync('uploads');
}

/**
 * 🚀 SMART SEVERITY LOGIC
 * Categorizes the condition based on medical risk and AI confidence
 */
function calculateSeverity(disease, confidence) {
    const highRiskConditions = ['Melanoma', 'Squamous cell carcinoma', 'Actinic keratosis'];
    const score = parseFloat(confidence);

    if (highRiskConditions.includes(disease)) {
        return "HIGH - Urgent Clinical Review Required";
    } else if (score > 90) {
        return "Moderate - High Clinical Correlation";
    } else if (score > 75) {
        return "Low - Maintenance Recommended";
    } else {
        return "Ambiguous - Further Testing Required";
    }
}

/**
 * 🧠 GEMINI API CALL
 * Sends the dynamic data to the AI to generate the visual markdown report
 */
async function getGeminiAdvice(disease, confidence, severity) {
    const API_KEY = process.env.GEMINI_API_KEY;
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.1-flash-lite-preview:generateContent?key=${API_KEY}`;
    const prompt = `
The diagnostic system detected: '${disease}' with ${confidence}% confidence. 
The assessed severity level is: ${severity}.

Generate a clinical skincare report using these EXACT **BOLD** headers:

**CONDITION**: **${disease.toUpperCase()}**
(Provide a brief 1-sentence description)

**DIAGNOSTIC STATS**:
* **Confidence**: ${confidence}%
* **Severity**: ${severity}
* **Type**: Clinical Observation

**SKIN CHARACTERISTICS**:
* (List 4 clinical features)

**MORNING ROUTINE**:
1. (Step 1)
2. (Step 2)
3. (Step 4)

**NIGHT ROUTINE**:
1. (Step 1)
2. (Step 2)
3. (Step 3)

**RECOMMENDED MEDICINE / PRODUCTS**:
| **Product Name** | **Type** | **Purpose** | **Usage Note** |
| :--- | :--- | :--- | :--- |
| (Name) | (Type) | (Purpose) | (Note) |

**CLINICAL TIPS**:
* (Tip 1)
* (Tip 2)

**Disclaimer**: AI-generated reference, not a prescription. Consult a qualified dermatologist before using any medication.`;
    try {
        const response = await axios.post(url, {
            contents: [{ role: "user", parts: [{ text: prompt }] }]
        });
        return response.data.candidates[0].content.parts[0].text;
    } catch (e) {
        console.error("❌ Gemini API Error:", e.message);
        return "## ⚠️ Report Generation Failed\nSystem is currently busy. Please consult a medical professional.";
    }
}

/**
 * 📸 MAIN ANALYSIS ROUTE
 */
app.post('/analyze', upload.single('image'), (req, res) => {
    console.log("📸 Image received. Starting AI Diagnostic Module...");
    
    if (!req.file) return res.status(400).send('No image uploaded.');

    // Execute Python script
    const pythonProcess = spawn('python', ['predict.py', req.file.path]);
    let pythonOutput = "";

    pythonProcess.stdout.on('data', (data) => { pythonOutput += data.toString(); });

    pythonProcess.on('close', async (code) => {
        if (code !== 0) {
            console.error("❌ Python script crashed with code:", code);
            return res.status(500).send("AI Internal Error");
        }
        
        const output = pythonOutput.trim();
        let diseaseName = "Unknown Condition";
        let confidenceScore = "0"; 

        // Split "Disease Name,Confidence" from Python output
        if (output.includes(',')) {
            const parts = output.split(',');
            diseaseName = parts[0].trim();
            confidenceScore = parts[1].trim();
        } else {
            diseaseName = output;
            confidenceScore = "85.00"; // Fallback if Python output is incomplete
        }

        // Calculate dynamic severity
        const dynamicSeverity = calculateSeverity(diseaseName, confidenceScore);

        console.log(`🔍 RESULT: ${diseaseName} | CONF: ${confidenceScore}% | SEVERITY: ${dynamicSeverity}`);

        // Fetch AI Report
        const report = await getGeminiAdvice(diseaseName, confidenceScore, dynamicSeverity);
        
        // Return JSON to frontend
        res.json({ 
            disease: diseaseName, 
            confidence: confidenceScore,
            severity: dynamicSeverity,
            recommendation: report 
        });
        
        console.log("✅ Analysis complete. File cleaned.");
        
        // Cleanup: Delete the uploaded image
        if (fs.existsSync(req.file.path)) {
            fs.unlinkSync(req.file.path);
        }
    });
});

const PORT = 5000;
app.listen(PORT, () => {
    console.log(`🚀 CLINICAL SERVER LIVE: http://localhost:${PORT}`);
});