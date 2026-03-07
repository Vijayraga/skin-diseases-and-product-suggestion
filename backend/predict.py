import os
os.environ['TF_CPP_MIN_LOG_LEVEL'] = '2'
import sys
import tensorflow as tf
import numpy as np
from tensorflow.keras.preprocessing import image

# Load model
model = tf.keras.models.load_model('skin_disease_classifier.keras')

LABELS = {
    0: 'Actinic keratosis', 1: 'Atopic Dermatitis', 2: 'Benign keratosis', 
    3: 'Dermatofibroma', 4: 'Melanocytic nevus', 5: 'Melanoma', 
    6: 'Squamous cell carcinoma', 7: 'Tinea Ringworm Candidiasis', 8: 'Vascular lesion'
}

def run_ai(img_path):
    try:
        # Match notebook: Resize to 224x224 and use RGB
        img = image.load_img(img_path, target_size=(224, 224))
        x = image.img_to_array(img) / 255.0
        x = np.expand_dims(x, axis=0)
        
        preds = model.predict(x, verbose=0)
        return LABELS[np.argmax(preds[0])]
    except Exception as e:
        return f"Error: {str(e)}"

if __name__ == "__main__":
    if len(sys.argv) > 1:
        print(run_ai(sys.argv[1]))