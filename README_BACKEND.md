# ASL Backend Setup Instructions

This project integrates the ASL recognition model from [anshkamkhalia/aslt](https://github.com/anshkamkhalia/aslt) as a local backend server.

## Setup Steps

### 1. Install Python Dependencies

```bash
pip install -r requirements.txt
```

### 2. Download the ASL Repository and Model

You have two options:

#### Option A: Automatic Setup (if git is installed)
```bash
python setup_backend.py
```

#### Option B: Manual Setup
1. Clone or download the repository:
   ```bash
   git clone https://github.com/anshkamkhalia/aslt.git asl_repo
   ```

2. Copy the model file:
   - Find `best_model.keras` or `wlasl_best.keras` in the repository
   - Create a directory: `mkdir asl_model`
   - Copy the model file to `asl_model/best_model.keras`

### 3. Verify Setup

Check that the model file exists:
- `asl_model/best_model.keras` should exist

### 4. Test the Backend Server

Start the server manually to test:
```bash
python backend_server.py
```

The server should start on `http://localhost:5000`

### 5. Run the Electron App

The Electron app will automatically start the Python server when it launches:
```bash
npm start
```

## API Endpoints

- `POST /predict` - Send an image frame and get ASL gesture prediction
- `GET /health` - Check server health
- `GET /model-status` - Check if model is loaded

## Troubleshooting

### Model Not Found
- Make sure `asl_model/best_model.keras` exists
- Check the file path in `backend_server.py`

### Python Server Won't Start
- Make sure Python 3.8+ is installed
- Check that all dependencies are installed: `pip install -r requirements.txt`
- Try running `python backend_server.py` manually to see error messages

### Port Already in Use
- If port 5000 is in use, change it in `backend_server.py` and `main.js`

## Model Architecture

The model recognizes 5 ASL gestures:
1. NO
2. YES
3. HELLO
4. SORRY
5. THANK YOU

Based on the repository: https://github.com/anshkamkhalia/aslt

