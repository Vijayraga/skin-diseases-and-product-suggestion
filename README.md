# DERMA-LOGIC AI - Skin Care and Remedy Recommendation System

A full-stack AI-powered dermatological diagnosis system that classifies skin diseases from images and provides clinical-grade skincare management recommendations.

## Overview

DERMA-LOGIC AI combines deep learning with generative AI to:
- **Classify** skin conditions using a trained Keras model (9 disease categories)
- **Analyze** clinical images with high accuracy
- **Generate** personalized skincare recommendations using Google Gemini API
- **Deliver** formal, medical-grade clinical advice

## Key Features

✨ **AI-Powered Disease Detection** - Classifies 9 skin conditions:
- Actinic keratosis
- Atopic Dermatitis
- Benign keratosis
- Dermatofibroma
- Melanocytic nevus
- Melanoma
- Squamous cell carcinoma
- Tinea Ringworm Candidiasis
- Vascular lesion

📋 **Clinical Recommendations** - Generates AI-powered skincare tips with focus on:
- Observation and monitoring
- UV protection strategies
- Professional consultation guidance

🎨 **Modern Web Interface** - Clean, responsive UI built with React and Tailwind CSS

## Tech Stack

### Backend
- **Runtime**: Node.js with Express.js
- **ML Framework**: TensorFlow/Keras (Python)
- **AI Models**: 
  - Keras classifier (`skin_disease_classifier.keras`)
  - Google Gemini API (v1beta, flash-preview)
- **Dependencies**: Express, Multer, Axios, CORS, dotenv

### Frontend
- **Framework**: React 19.2.0 with Vite
- **Styling**: Tailwind CSS
- **Components**: Lucide React icons
- **Markdown Rendering**: React Markdown
- **HTTP Client**: Axios

## Project Structure

```
├── backend/
│   ├── server.js                          # Express API server
│   ├── predict.py                         # Keras model inference
│   ├── skin_disease_classifier.keras      # Pre-trained ML model
│   ├── package.json                       # Node dependencies
│   ├── .env                               # Environment variables
│   ├── uploads/                           # User-uploaded images
│   └── model_code/                        # Training notebooks
│
├── frontend/
│   ├── src/
│   │   ├── App.jsx                        # Main React component
│   │   ├── index.css                      # Global styles
│   │   └── main.jsx                       # Entry point
│   ├── package.json                       # React dependencies
│   ├── vite.config.js                     # Build configuration
│   └── tailwind.config.js                 # Tailwind theming
```

## Installation & Setup

### Prerequisites
- Node.js (v18+)
- Python 3.8+
- Google Generative AI API key

### Backend Setup

1. Navigate to backend directory:
```bash
cd backend
```

2. Install dependencies:
```bash
npm install
```

3. Create `.env` file with your API key:
```
GEMINI_API_KEY=your_google_api_key_here
```

4. Start the server:
```bash
npm start          # Production
npm run dev        # Development with --watch
```

The API will run on `http://localhost:5000`

### Frontend Setup

1. Navigate to frontend directory:
```bash
cd frontend
```

2. Install dependencies:
```bash
npm install
```

3. Start development server:
```bash
npm run dev
```

4. Build for production:
```bash
npm run build
```

The frontend will run on `http://localhost:5173` (Vite default)

## API Endpoints

### POST `/analyze`
Analyzes a skin condition image and generates recommendations.

**Request:**
- Content-Type: `multipart/form-data`
- Parameter: `image` (file)

**Response:**
```json
{
  "disease": "Melanoma",
  "confidence": 0.92,
  "advice": "Clinical-grade skincare management advice from Gemini API..."
}
```

**Error Handling:**
- Returns fallback clinical message if Gemini API is unavailable
- Implements retry logic for API rate limiting (503 errors)

## Usage Workflow

1. **Upload Image** - Click upload area to select a skin lesion image
2. **Generate Report** - System analyzes image and queries Gemini API for advice
3. **View Results** - Display disease classification and personalized recommendations
4. **Clear & Retry** - Reset and analyze a different image

## Environment Variables

```
GEMINI_API_KEY        # Google Gemini API authentication key (required)
```

## Model Details

The Keras model (`skin_disease_classifier.keras`):
- Input: 224×224 RGB images
- Preprocessing: Normalization by 255
- Output: 9-class probability distribution
- Training data: HAM10000 dataset (dermatological images)

## Development Notes

- **Current Version**: 2026.1
- **Last Updated**: March 2026
- **API Version**: Gemini 3 Flash Preview (March 2026)
- **Python Requirements**: TensorFlow/Keras compatible versions

## Clinical Disclaimer

⚠️ **Medical Advice Notice**: This system is designed as a diagnostic aid only. Results should not replace professional medical evaluation. Always consult a board-certified dermatologist for formal diagnosis and treatment planning.

## Future Enhancements

- [ ] Image preprocessing pipeline
- [ ] Confidence score visualization
- [ ] Historical record management
- [ ] Multi-image batch analysis
- [ ] Dermatologist review integration
- [ ] Mobile app version

## Author

Skin Care and Remedy Recommendation System Team