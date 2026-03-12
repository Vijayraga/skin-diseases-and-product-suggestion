import os
import sys

# Suppress TensorFlow logs
os.environ['TF_CPP_MIN_LOG_LEVEL'] = '2'

import tensorflow as tf
import numpy as np
from tensorflow.keras.preprocessing import image

# 1. Load the model once
try:
    model = tf.keras.models.load_model('skin_disease_classifier.keras')
except Exception as e:
    print(f"Error: Could not load model file. {str(e)}")
    sys.exit(1)

# 2. Define the Labels exactly as your model was trained
LABELS = {
    0: 'Actinic keratosis', 1: 'Atopic Dermatitis', 2: 'Benign keratosis', 
    3: 'Dermatofibroma', 4: 'Melanocytic nevus', 5: 'Melanoma', 
    6: 'Squamous cell carcinoma', 7: 'Tinea Ringworm Candidiasis', 8: 'Vascular lesion'
}

def run_ai(img_path):
    try:
        # Load and preprocess image
        img = image.load_img(img_path, target_size=(224, 224))
        x = image.img_to_array(img) / 255.0
        x = np.expand_dims(x, axis=0)
        
        # Perform Prediction
        preds = model.predict(x, verbose=0)[0]
        best_index = np.argmax(preds)
        
        # Calculate Confidence
        disease_name = LABELS[best_index]
        confidence_score = preds[best_index] * 100
        
        # CRITICAL: Print exactly in the format Node.js expects: "Name,Confidence"
        return f"{disease_name},{confidence_score:.2f}"
        
    except Exception as e:
        return f"Error: {str(e)}"

if __name__ == "__main__":
    # Ensure a file path was provided
    if len(sys.argv) > 1:
        img_path = sys.argv[1]
        if os.path.exists(img_path):
            result = run_ai(img_path)
            print(result)
        else:
            print("Error: Image path does not exist.")
            sys.exit(1)
    else:
        print("Error: No image path provided.")
        sys.exit(1)