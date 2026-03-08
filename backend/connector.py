import os
os.environ['TF_CPP_MIN_LOG_LEVEL'] = '2'
from fastapi import FastAPI, File, UploadFile
import tensorflow as tf
import numpy as np
from PIL import Image
import io

app = FastAPI()

# Load the model exported at the end of your notebook
MODEL_PATH = 'skin_disease_classifier.keras'
model = tf.keras.models.load_model(MODEL_PATH)

# THE FIX: Updated to the 9 classes from your specific Kaggle notebook
LABELS = {
    0: 'Actinic keratosis', 
    1: 'Atopic Dermatitis', 
    2: 'Benign keratosis', 
    3: 'Dermatofibroma', 
    4: 'Melanocytic nevus', 
    5: 'Melanoma', 
    6: 'Squamous cell carcinoma', 
    7: 'Tinea Ringworm Candidiasis', 
    8: 'Vascular lesion'
}

@app.post("/predict")
async def predict(file: UploadFile = File(...)):
    try:
        contents = await file.read()
        # Use PIL to match the Keras load_img (RGB) used in your notebook
        img = Image.open(io.BytesIO(contents)).convert('RGB')
        
        # THE FIX: Resize to 224x224 (Matches your VGG16 input)
        img = img.resize((224, 224))
        
        # THE FIX: Normalize by 255.0 (Matches your x_train / 255.0)
        img_array = np.array(img).astype('float32') / 255.0
        img_array = np.expand_dims(img_array, axis=0)
        
        preds = model.predict(img_array, verbose=0)
        class_idx = np.argmax(preds[0])
        confidence = float(np.max(preds[0]))
        
        return {
            "success": True,
            "label": LABELS[class_idx],
            "confidence": round(confidence, 4),
            "all_scores": {LABELS[i]: float(preds[0][i]) for i in range(len(LABELS))}
        }
    except Exception as e:
        return {"success": False, "error": str(e)}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=5000)