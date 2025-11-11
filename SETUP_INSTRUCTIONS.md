# ASL Project - Setup Instructions

## Overview

This project integrates the ASL (American Sign Language) recognition model from [anshkamkhalia/aslt](https://github.com/anshkamkhalia/aslt) as a local backend, eliminating the need for the external API.

## Quick Start

### 1. Install Python Dependencies

```bash
pip install -r requirements.txt
```

Required packages:
- Flask (web server)
- TensorFlow (ML model)
- MediaPipe (hand detection)
- OpenCV (image processing)
- NumPy (numerical operations)

### 2. Download the ASL Model

**Option A: Automatic (if git is installed)**
```bash
python setup_backend.py
```

**Option B: Manual**
1. Clone the repository:
   ```bash
   git clone https://github.com/anshkamkhalia/aslt.git asl_repo
   ```

2. Copy the model file:
   ```bash
   mkdir asl_model
   copy asl_repo\best_model.keras asl_model\best_model.keras
   ```
   (On Linux/Mac: `cp asl_repo/best_model.keras asl_model/best_model.keras`)

### 3. Verify Setup

Check that the model file exists:
- `asl_model/best_model.keras` should be present

### 4. Run the Application

```bash
npm start
```

The Electron app will automatically:
1. Start the Python backend server on `http://localhost:5000`
2. Connect the camera feed to the backend
3. Display ASL gesture predictions

## How It Works

1. **Camera Feed**: The Electron app captures video frames from your webcam
2. **Frame Processing**: Frames are sent to the local Python server every 1.5 seconds
3. **Hand Detection**: MediaPipe detects hand landmarks in the image
4. **Gesture Recognition**: The TensorFlow model predicts which ASL gesture is being shown
5. **Display**: Predictions are shown in the transcript window

## Supported Gestures

The model recognizes 5 ASL gestures:
1. **NO**
2. **YES**
3. **HELLO**
4. **SORRY**
5. **THANK YOU**

## Troubleshooting

### Python Server Won't Start
- Ensure Python 3.8+ is installed: `python --version`
- Install dependencies: `pip install -r requirements.txt`
- Check console for error messages

### Model Not Found
- Verify `asl_model/best_model.keras` exists
- Run `python setup_backend.py` to download it
- Or manually download from the repository

### Port 5000 Already in Use
- Change the port in `backend_server.py` (line 180)
- Update `main.js` API_ENDPOINT (line 208)

### Camera Not Working
- Grant camera permissions in Windows Settings
- Check that no other app is using the camera
- See the debug camera window for status

## File Structure

```
ASL_project/
├── main.js              # Electron main process
├── preload.js           # Preload script
├── package.json         # Node dependencies
├── backend_server.py    # Python Flask server
├── requirements.txt     # Python dependencies
├── setup_backend.py     # Setup script
├── asl_model/          # Model directory
│   └── best_model.keras # ASL recognition model
└── README_BACKEND.md    # Detailed backend docs
```

## API Endpoints

- `POST /predict` - Send image frame, get gesture prediction
- `GET /health` - Server health check
- `GET /model-status` - Check if model is loaded

## Development

To test the backend server separately:
```bash
python backend_server.py
```

Then test with:
```bash
curl -X POST http://localhost:5000/predict -F "frame=@test_image.jpg"
```

## Notes

- The backend server starts automatically when the Electron app launches
- The server stops when the app closes
- Model loading happens on server startup
- First prediction may be slower due to model initialization

