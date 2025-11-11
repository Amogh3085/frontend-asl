"""
ASL Recognition Backend Server
Based on: https://github.com/anshkamkhalia/aslt
"""
import os
import sys
import numpy as np
from flask import Flask, request, jsonify
from flask_cors import CORS
import cv2
import mediapipe as mp
import tensorflow as tf
from tensorflow import keras
import io
from PIL import Image

app = Flask(__name__)
CORS(app)  # Enable CORS for Electron app

# Initialize MediaPipe Hands
mp_hands = mp.solutions.hands
mp_drawing = mp.solutions.drawing_utils
hands = mp_hands.Hands(
    static_image_mode=False,
    max_num_hands=1,
    min_detection_confidence=0.65,
    min_tracking_confidence=0.6
)

# Model paths
MODEL_DIR = os.path.join(os.path.dirname(__file__), 'asl_model')
MODEL_PATH = os.path.join(MODEL_DIR, 'best_model.keras')

# Load model
model = None
model_loaded = False

def load_model():
    """Load the ASL recognition model"""
    global model, model_loaded
    try:
        if os.path.exists(MODEL_PATH):
            print(f"Loading model from {MODEL_PATH}")
            model = keras.models.load_model(MODEL_PATH)
            model_loaded = True
            print("Model loaded successfully!")
        else:
            print(f"Model not found at {MODEL_PATH}")
            print("Please download the model from the ASL repository")
            model_loaded = False
    except Exception as e:
        print(f"Error loading model: {e}")
        model_loaded = False

def extract_landmarks(image):
    """Extract hand landmarks from image using MediaPipe"""
    # Convert to RGB
    image_rgb = cv2.cvtColor(image, cv2.COLOR_BGR2RGB)
    
    # Process with MediaPipe
    results = hands.process(image_rgb)
    
    if results.multi_hand_landmarks:
        # Get landmarks from first hand
        hand_landmarks = results.multi_hand_landmarks[0]
        
        # Extract 21 landmarks (x, y, z) = 63 features
        landmarks = []
        for landmark in hand_landmarks.landmark:
            landmarks.extend([landmark.x, landmark.y, landmark.z])
        
        return np.array(landmarks).reshape(1, 1, 63)
    else:
        return None

def predict_gesture(landmarks):
    """Predict gesture from landmarks"""
    if not model_loaded or model is None:
        return None, 0.0
    
    try:
        # Model expects sequence input - repeat landmarks to create sequence
        # Based on the repository, it uses LSTM which expects sequences
        sequence = np.repeat(landmarks, 30, axis=1)  # Create sequence of 30 frames
        
        # Make prediction
        prediction = model.predict(sequence, verbose=0)
        
        # Get class with highest probability
        class_idx = np.argmax(prediction[0])
        confidence = float(prediction[0][class_idx])
        
        # Map to gesture names
        gestures = ['NO', 'YES', 'HELLO', 'SORRY', 'THANK YOU']
        
        if class_idx < len(gestures):
            return gestures[class_idx], confidence
        else:
            return f"Class_{class_idx}", confidence
    except Exception as e:
        print(f"Prediction error: {e}")
        return None, 0.0

@app.route('/predict', methods=['POST'])
def predict():
    """API endpoint to predict ASL gesture from image"""
    try:
        if 'frame' not in request.files:
            return jsonify({'error': 'No frame provided'}), 400
        
        file = request.files['frame']
        if file.filename == '':
            return jsonify({'error': 'Empty file'}), 400
        
        # Read image
        image_bytes = file.read()
        nparr = np.frombuffer(image_bytes, np.uint8)
        image = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
        
        if image is None:
            return jsonify({'error': 'Invalid image'}), 400
        
        # Extract landmarks
        landmarks = extract_landmarks(image)
        
        if landmarks is None:
            return jsonify({
                'prediction': 'No hand detected',
                'confidence': 0.0
            }), 200
        
        # Predict gesture
        gesture, confidence = predict_gesture(landmarks)
        
        if gesture is None:
            return jsonify({
                'prediction': 'Model not loaded',
                'confidence': 0.0
            }), 200
        
        return jsonify({
            'prediction': gesture,
            'confidence': confidence,
            'label': gesture  # For compatibility
        }), 200
        
    except Exception as e:
        print(f"Error in predict endpoint: {e}")
        import traceback
        traceback.print_exc()
        return jsonify({'error': str(e)}), 500

@app.route('/health', methods=['GET'])
def health():
    """Health check endpoint"""
    return jsonify({
        'status': 'ok',
        'model_loaded': model_loaded
    }), 200

@app.route('/model-status', methods=['GET'])
def model_status():
    """Check model status"""
    return jsonify({
        'model_loaded': model_loaded,
        'model_path': MODEL_PATH,
        'model_exists': os.path.exists(MODEL_PATH) if MODEL_PATH else False
    }), 200

if __name__ == '__main__':
    print("Starting ASL Recognition Backend Server...")
    print(f"Model directory: {MODEL_DIR}")
    print(f"Model path: {MODEL_PATH}")
    
    # Load model on startup
    load_model()
    
    # Start server
    print("Server starting on http://localhost:5000")
    app.run(host='127.0.0.1', port=5000, debug=False, threaded=True)

