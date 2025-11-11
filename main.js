const { app, BrowserWindow, nativeTheme, ipcMain, session, dialog, shell } = require('electron');
const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');

if (require('electron-squirrel-startup')) {
  app.quit();
}

const isDev = process.env.NODE_ENV === 'development';

const WINDOW_BOUNDS = Object.freeze({
  width: 240,
  minHeight: 200,
  maxHeight: 420
});

const createWindow = () => {
  const win = new BrowserWindow({
    width: WINDOW_BOUNDS.width,
    height: WINDOW_BOUNDS.minHeight,
    minWidth: WINDOW_BOUNDS.width,
    minHeight: WINDOW_BOUNDS.minHeight,
    maxHeight: WINDOW_BOUNDS.maxHeight,
    useContentSize: true,
    frame: false,
    transparent: true,
    hasShadow: false,
    backgroundColor: '#00000000',
    resizable: false,
    alwaysOnTop: true,
    skipTaskbar: false,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js'),
      webSecurity: false,
      allowRunningInsecureContent: true
    }
  });

  nativeTheme.themeSource = 'dark';

  const htmlContent = `
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>ASL Translator</title>
      <style>
        :root {
          color-scheme: dark;
        }

        html, body {
          margin: 0;
          padding: 0;
          background: rgba(0, 0, 0, 0);
          color: #f8fafc;
          font-family: 'Segoe UI', sans-serif;
        }

        body {
          display: flex;
          align-items: center;
          justify-content: center;
          height: 100vh;
          margin: 0;
        }

        .panel {
          width: 100%;
          max-width: 240px;
          min-height: 0;
          padding: 12px;
          border-radius: 16px;
          background: linear-gradient(
            135deg,
            rgba(15, 23, 42, 0.75),
            rgba(30, 64, 175, 0.65)
          );
          backdrop-filter: blur(16px);
          border: 1px solid rgba(148, 163, 184, 0.2);
          display: flex;
          flex-direction: column;
          gap: 8px;
          -webkit-app-region: drag;
          box-sizing: border-box;
        }

        .panel-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
        }

        .title {
          margin: 0;
          font-size: 15px;
          font-weight: 700;
          letter-spacing: 0.6px;
          -webkit-app-region: drag;
          flex: 1;
        }

        .close-btn {
          width: 20px;
          height: 20px;
          border: none;
          border-radius: 4px;
          font-size: 12px;
          font-weight: 600;
          color: #0f172a;
          background: rgba(248, 250, 252, 0.95);
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          -webkit-app-region: no-drag;
          transition: transform 0.16s ease, background 0.16s ease;
          position: relative;
          z-index: 10000;
          pointer-events: auto;
          flex-shrink: 0;
          user-select: none;
        }

        .close-btn:hover {
          transform: translateY(-1px);
          background: rgba(248, 250, 252, 1);
        }

        .transcript {
          flex: 1 1 auto;
          margin-top: 4px;
          padding: 8px;
          border-radius: 10px;
          background: rgba(15, 23, 42, 0.55);
          border: 1px solid rgba(148, 163, 184, 0.28);
          overflow-y: hidden;
          -webkit-app-region: no-drag;
          display: flex;
          flex-direction: column;
          gap: 6px;
        }

        .transcript.scrollable {
          overflow-y: auto;
        }

        .transcript-item {
          margin: 0;
          color: #f8fafc;
          font-size: 10px;
          line-height: 1.35;
        }

        .timestamp {
          display: block;
          font-size: 8px;
          color: rgba(148, 163, 184, 0.85);
          margin-bottom: 2px;
          text-transform: uppercase;
          letter-spacing: 0.5px;
        }

        .capture-feed {
          position: absolute;
          top: -9999px;
          left: -9999px;
          width: 160px;
          height: 120px;
          pointer-events: none;
          opacity: 0;
        }

        canvas {
          display: none;
        }
      </style>
    </head>
    <body>
      <div class="panel">
        <div class="panel-header">
          <h1 class="title">ASL Translator</h1>
          <button id="close-btn" class="close-btn" aria-label="Close window" onclick="if(window.shell&&window.shell.closeWindow){window.shell.closeWindow();}else{window.close();}return false;">×</button>
        </div>
        <div class="transcript" id="transcript-box"></div>
        <video id="camera-feed" class="capture-feed" autoplay playsinline muted></video>
        <canvas id="frame-buffer"></canvas>
      </div>
      <script>
        // Ensure navigator.mediaDevices exists - it should be available in Electron
        // Wait for the page to be fully ready before accessing mediaDevices
        window.addEventListener('DOMContentLoaded', () => {
          if (!navigator.mediaDevices) {
            console.warn('navigator.mediaDevices is not available');
          } else if (!navigator.mediaDevices.getUserMedia) {
            console.warn('navigator.mediaDevices.getUserMedia is not available');
          }
        });
      </script>
      <script src="https://cdn.jsdelivr.net/npm/@mediapipe/hands/hands.js"></script>
      <script>
        const API_ENDPOINT = 'http://localhost:5000/predict';
        const SEND_INTERVAL_MS = 1500;

        const closeButton = document.getElementById('close-btn');
        const transcriptBox = document.getElementById('transcript-box');
        const videoEl = document.getElementById('camera-feed');
        const canvasEl = document.getElementById('frame-buffer');
        const canvasCtx = canvasEl.getContext('2d');
        const panelEl = document.querySelector('.panel');
        const headerEl = document.querySelector('.panel-header');

        const WINDOW_SIZING = {
          width: 240,
          minHeight: 200,
          maxHeight: 420
        };

        let lastKnownHeight = WINDOW_SIZING.minHeight;

        // Fix close button - use multiple methods to ensure it works
        function closeWindow() {
          console.log('closeWindow function called');
          if (window.shell && window.shell.closeWindow) {
            console.log('Using window.shell.closeWindow');
            try {
              window.shell.closeWindow();
            } catch (err) {
              console.error('Error calling closeWindow:', err);
              if (window.close) window.close();
            }
          } else if (window.close) {
            console.log('Using window.close fallback');
            window.close();
          } else {
            console.error('No close method available');
          }
        }

        // Setup close button with multiple event handlers
        function setupCloseButton() {
          const btn = document.getElementById('close-btn');
          if (!btn) {
            console.error('Close button not found');
            return false;
          }

          // Remove all existing event listeners by cloning
          const newBtn = btn.cloneNode(true);
          btn.parentNode.replaceChild(newBtn, btn);

          // Add multiple event handlers
          newBtn.onclick = (e) => {
            e.preventDefault();
            e.stopPropagation();
            e.stopImmediatePropagation();
            console.log('onclick handler triggered');
            closeWindow();
            return false;
          };

          newBtn.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            e.stopImmediatePropagation();
            console.log('addEventListener click triggered');
            closeWindow();
            return false;
          }, true); // Use capture phase

          newBtn.addEventListener('mousedown', (e) => {
            e.preventDefault();
            e.stopPropagation();
            console.log('mousedown triggered');
            closeWindow();
            return false;
          }, true);

          // Also handle pointer events
          newBtn.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            e.stopPropagation();
            console.log('pointerdown triggered');
            closeWindow();
            return false;
          }, true);

          console.log('Close button setup complete');
          return true;
        }

        // Setup button immediately and retry if needed
        function initCloseButton() {
          if (setupCloseButton()) {
            console.log('Close button initialized successfully');
          } else {
            // Retry after a delay
            setTimeout(() => {
              if (setupCloseButton()) {
                console.log('Close button initialized on retry');
              }
            }, 100);
          }
        }

        // Setup on multiple events
        if (document.readyState === 'loading') {
          document.addEventListener('DOMContentLoaded', initCloseButton);
        } else {
          initCloseButton();
        }

        window.addEventListener('load', () => {
          setTimeout(initCloseButton, 100);
        });

        let lastSent = 0;
        let pending = false;

        const transcriptEntries = [];
        const MAX_ENTRIES = 40;

        function adjustWindowSize() {
          if (!panelEl || !headerEl) {
            return;
          }

          window.requestAnimationFrame(() => {
            const panelStyles = window.getComputedStyle(panelEl);
            const paddingY = parseFloat(panelStyles.paddingTop || '0') + parseFloat(panelStyles.paddingBottom || '0');
            const headerHeight = headerEl.offsetHeight || 0;
            const transcriptContentHeight = transcriptBox.scrollHeight || 0;

            const desiredHeight = Math.min(
              WINDOW_SIZING.maxHeight,
              Math.max(
                WINDOW_SIZING.minHeight,
                Math.round(headerHeight + transcriptContentHeight + paddingY)
              )
            );

            const availableTranscriptHeight = Math.max(
              60,
              desiredHeight - headerHeight - paddingY
            );
            transcriptBox.style.maxHeight = availableTranscriptHeight + 'px';

            const shouldScroll = transcriptBox.scrollHeight > transcriptBox.clientHeight + 1;
            transcriptBox.classList.toggle('scrollable', shouldScroll);

            if (Math.abs(desiredHeight - lastKnownHeight) > 2) {
              if (window.shell?.resizeWindow) {
                window.shell.resizeWindow({
                  width: WINDOW_SIZING.width,
                  height: desiredHeight
                });
              }
              lastKnownHeight = desiredHeight;
            }
          });
        }

        function renderTranscript() {
          transcriptBox.replaceChildren();

          transcriptEntries.forEach(entry => {
            const item = document.createElement('p');
            item.className = 'transcript-item';

            const timeEl = document.createElement('span');
            timeEl.className = 'timestamp';
            timeEl.textContent = entry.timestamp;

            item.appendChild(timeEl);
            item.appendChild(document.createTextNode(entry.text));

            transcriptBox.appendChild(item);
          });

          transcriptBox.scrollTop = 0;
          adjustWindowSize();
        }

        function appendTranscriptEntry(text) {
          if (!text) return;

          const now = new Date();
          const timestamp = now.toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit'
          });

          transcriptEntries.unshift({ timestamp, text });

          if (transcriptEntries.length > MAX_ENTRIES) {
            transcriptEntries.pop();
          }

          renderTranscript();
        }

        async function sendFrame(blob) {
          if (!blob) return;
          pending = true;

          // Notify debug window about API call via IPC
          if (window.shell && window.shell.notifyApiCall) {
            window.shell.notifyApiCall();
          }

          try {
            const formData = new FormData();
            formData.append('frame', blob, 'frame.jpg');

            const response = await fetch(API_ENDPOINT, {
              method: 'POST',
              body: formData
            });

            if (!response.ok) {
              throw new Error(\`API error: \${response.status}\`);
            }

            const result = await response.json();
            const label = result?.prediction || result?.label || JSON.stringify(result);
            const finalLabel = (label ?? 'No prediction').toString();
            appendTranscriptEntry(finalLabel);
            
            // Notify debug window about successful API call
            if (window.shell && window.shell.notifyApiStatus) {
              window.shell.notifyApiStatus(true);
            }
          } catch (error) {
            console.error('Prediction error', error);
            appendTranscriptEntry('Error contacting API');
            
            // Notify debug window about API error
            if (window.shell && window.shell.notifyApiStatus) {
              window.shell.notifyApiStatus(false);
            }
          } finally {
            pending = false;
          }
        }

        function processResults(results) {
          const now = Date.now();
          if (pending || now - lastSent < SEND_INTERVAL_MS || !results?.image) {
            return;
          }

          const { image } = results;
          canvasEl.width = image.width || videoEl.videoWidth;
          canvasEl.height = image.height || videoEl.videoHeight;
          canvasCtx.drawImage(image, 0, 0, canvasEl.width, canvasEl.height);

          canvasEl.toBlob(blob => {
            lastSent = Date.now();
            sendFrame(blob);
          }, 'image/jpeg', 0.85);
        }

        async function waitForMediaDevices(maxAttempts = 100, delay = 50) {
          for (let i = 0; i < maxAttempts; i++) {
            if (navigator.mediaDevices && typeof navigator.mediaDevices.getUserMedia === 'function') {
              // Test if getUserMedia actually works
              try {
                // Just check if it's callable, don't actually request camera yet
                return true;
              } catch (e) {
                // Continue waiting
              }
            }
            await new Promise(resolve => setTimeout(resolve, delay));
          }
          return false;
        }

        let cameraStream = null;
        let hands = null;
        let animationFrameId = null;

        async function bootstrap() {
          if (typeof Hands === 'undefined') {
            appendTranscriptEntry('Failed to load MediaPipe');
            return;
          }

          // Wait for navigator.mediaDevices to be available
          appendTranscriptEntry('Initializing camera...');
          const mediaDevicesAvailable = await waitForMediaDevices();
          if (!mediaDevicesAvailable) {
            appendTranscriptEntry('Camera API not available');
            return;
          }

          // Initialize MediaPipe Hands
          hands = new Hands({
            locateFile: file => \`https://cdn.jsdelivr.net/npm/@mediapipe/hands/\${file}\`
          });

          hands.setOptions({
            maxNumHands: 1,
            modelComplexity: 1,
            minDetectionConfidence: 0.65,
            minTrackingConfidence: 0.6
          });

          hands.onResults(processResults);

          // Get camera stream directly - more reliable than MediaPipe Camera class
          try {
            console.log('Requesting camera access...');
            appendTranscriptEntry('Requesting camera...');
            
            cameraStream = await navigator.mediaDevices.getUserMedia({
              video: {
                width: { ideal: 640 },
                height: { ideal: 480 },
                facingMode: 'user'
              }
            });
            
            console.log('Camera stream obtained!');
            videoEl.srcObject = cameraStream;
            
            // Wait for video to be ready
            await new Promise((resolve) => {
              videoEl.onloadedmetadata = () => {
                videoEl.play();
                resolve();
              };
            });
            
            appendTranscriptEntry('Camera working!');
            console.log('Camera initialized successfully');
            
            // Start processing frames
            processVideoFrame();
            
          } catch (cameraError) {
            console.error('Camera error:', cameraError);
            const errorName = cameraError.name || '';
            const errorMessage = cameraError.message || '';
            
            if (errorName === 'NotAllowedError' || errorMessage.includes('Permission') || errorMessage.includes('denied')) {
              appendTranscriptEntry('Permission denied');
              appendTranscriptEntry('Enable camera in Windows Settings');
              if (window.shell && window.shell.showPermissionDialog) {
                setTimeout(() => window.shell.showPermissionDialog(), 500);
              }
            } else if (errorName === 'NotFoundError' || errorMessage.includes('not found')) {
              appendTranscriptEntry('No camera found');
            } else if (errorName === 'NotReadableError' || errorMessage.includes('in use')) {
              appendTranscriptEntry('Camera in use');
              appendTranscriptEntry('Close other apps');
            } else {
              appendTranscriptEntry('Error: ' + errorName);
              console.error('Full error:', cameraError);
            }
          }
        }

        function processVideoFrame() {
          if (!videoEl || !hands || videoEl.readyState !== videoEl.HAVE_ENOUGH_DATA) {
            animationFrameId = requestAnimationFrame(processVideoFrame);
            return;
          }

          // Send frame to MediaPipe
          hands.send({ image: videoEl }).catch(err => {
            console.error('MediaPipe error:', err);
          });

          // Continue processing
          animationFrameId = requestAnimationFrame(processVideoFrame);
        }

        // Cleanup on page unload
        window.addEventListener('beforeunload', () => {
          if (cameraStream) {
            cameraStream.getTracks().forEach(track => track.stop());
          }
          if (animationFrameId) {
            cancelAnimationFrame(animationFrameId);
          }
        });

        window.addEventListener('load', () => {
          renderTranscript();
        });

        bootstrap();
      </script>
    </body>
    </html>
  `;

  // Wait for the page to finish loading before allowing media access
  win.webContents.once('did-finish-load', () => {
    // The page is now fully loaded and mediaDevices should be available
    console.log('Page finished loading, mediaDevices should be available');
  });

  if (isDev) {
    win.loadURL('http://localhost:5173');
  } else {
    // Write HTML to a temporary file and load it via file:// protocol
    // This ensures navigator.mediaDevices is available
    const htmlFilePath = path.join(app.getPath('userData'), 'index.html');
    try {
      fs.writeFileSync(htmlFilePath, htmlContent, 'utf8');
      win.loadFile(htmlFilePath);
    } catch (error) {
      console.error('Failed to write HTML file, falling back to data URL:', error);
      // Fallback to data URL if file write fails
    win.loadURL(`data:text/html;charset=UTF-8,${encodeURIComponent(htmlContent)}`);
    }
  }

  if (isDev) {
    win.webContents.openDevTools({ mode: 'detach' });
  }

  // Ensure the window remains above others even after losing focus.
  win.setAlwaysOnTop(true, 'screen-saver');

  // Create debug camera window
  createDebugCameraWindow(win);
};

// Store debug window reference globally
let debugWindow = null;

// Create a separate debug window to show live camera feed
const createDebugCameraWindow = (mainWindow) => {
  debugWindow = new BrowserWindow({
    width: 640,
    height: 480,
    title: 'Debug Camera View',
    frame: true,
    alwaysOnTop: false,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js'),
      webSecurity: false,
      allowRunningInsecureContent: true
    }
  });

  const debugHtmlContent = `
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Debug Camera View</title>
      <style>
        * {
          margin: 0;
          padding: 0;
          box-sizing: border-box;
        }
        body {
          background: #1a1a1a;
          color: #fff;
          font-family: 'Segoe UI', sans-serif;
          display: flex;
          flex-direction: column;
          height: 100vh;
          overflow: hidden;
        }
        .header {
          background: #2d2d2d;
          padding: 12px;
          border-bottom: 1px solid #444;
          display: flex;
          justify-content: space-between;
          align-items: center;
        }
        .title {
          font-size: 16px;
          font-weight: 600;
        }
        .status {
          font-size: 12px;
          padding: 4px 12px;
          border-radius: 12px;
          background: #444;
        }
        .status.connected {
          background: #22c55e;
        }
        .status.disconnected {
          background: #ef4444;
        }
        .video-container {
          flex: 1;
          display: flex;
          align-items: center;
          justify-content: center;
          background: #000;
          position: relative;
        }
        #debug-video {
          max-width: 100%;
          max-height: 100%;
          object-fit: contain;
        }
        .info-panel {
          background: #2d2d2d;
          padding: 12px;
          border-top: 1px solid #444;
          font-size: 11px;
          line-height: 1.6;
        }
        .info-row {
          display: flex;
          justify-content: space-between;
          margin-bottom: 4px;
        }
        .info-label {
          color: #aaa;
        }
        .info-value {
          color: #fff;
          font-weight: 500;
        }
      </style>
    </head>
    <body>
      <div class="header">
        <div class="title">🔍 Debug Camera View</div>
        <div class="status" id="status">Initializing...</div>
      </div>
      <div class="video-container">
        <video id="debug-video" autoplay playsinline muted></video>
      </div>
      <div class="info-panel">
        <div class="info-row">
          <span class="info-label">Camera Status:</span>
          <span class="info-value" id="camera-status">Waiting...</span>
        </div>
        <div class="info-row">
          <span class="info-label">API Status:</span>
          <span class="info-value" id="api-status">Not connected</span>
        </div>
        <div class="info-row">
          <span class="info-label">Last API Call:</span>
          <span class="info-value" id="last-api-call">Never</span>
        </div>
        <div class="info-row">
          <span class="info-label">Video Resolution:</span>
          <span class="info-value" id="video-resolution">-</span>
        </div>
      </div>
      <script>
        const videoEl = document.getElementById('debug-video');
        const statusEl = document.getElementById('status');
        const cameraStatusEl = document.getElementById('camera-status');
        const apiStatusEl = document.getElementById('api-status');
        const lastApiCallEl = document.getElementById('last-api-call');
        const videoResolutionEl = document.getElementById('video-resolution');

        let apiConnected = false;
        let lastApiCallTime = null;

        // Listen for IPC messages from main process about API status
        // Use window.shell API exposed by preload script
        if (window.shell && window.shell.onApiCallUpdate) {
          window.shell.onApiCallUpdate(() => {
            lastApiCallTime = new Date();
            updateApiStatus();
          });
        }
        
        if (window.shell && window.shell.onApiStatusUpdate) {
          window.shell.onApiStatusUpdate((data) => {
            if (data && typeof data.connected === 'boolean') {
              apiConnected = data.connected;
              updateApiStatus();
            }
          });
        }

        function updateApiStatus() {
          if (apiConnected) {
            apiStatusEl.textContent = 'Connected';
            apiStatusEl.style.color = '#22c55e';
            statusEl.textContent = 'Connected';
            statusEl.className = 'status connected';
          } else {
            apiStatusEl.textContent = 'Not connected';
            apiStatusEl.style.color = '#ef4444';
            statusEl.textContent = 'Disconnected';
            statusEl.className = 'status disconnected';
          }
          
          if (lastApiCallTime) {
            const secondsAgo = Math.floor((Date.now() - lastApiCallTime) / 1000);
            lastApiCallEl.textContent = secondsAgo + 's ago';
          }
        }

        function updateVideoInfo() {
          if (videoEl.videoWidth && videoEl.videoHeight) {
            videoResolutionEl.textContent = videoEl.videoWidth + 'x' + videoEl.videoHeight;
          }
        }

        videoEl.addEventListener('loadedmetadata', () => {
          updateVideoInfo();
          cameraStatusEl.textContent = 'Active';
          cameraStatusEl.style.color = '#22c55e';
        });

        videoEl.addEventListener('play', () => {
          cameraStatusEl.textContent = 'Streaming';
          cameraStatusEl.style.color = '#22c55e';
        });

        // Request camera access
        async function initCamera() {
          try {
            const stream = await navigator.mediaDevices.getUserMedia({
              video: {
                width: { ideal: 640 },
                height: { ideal: 480 }
              }
            });
            videoEl.srcObject = stream;
            cameraStatusEl.textContent = 'Connected';
            cameraStatusEl.style.color = '#22c55e';
            statusEl.textContent = 'Camera Active';
            statusEl.className = 'status connected';
          } catch (error) {
            console.error('Camera error:', error);
            cameraStatusEl.textContent = 'Error: ' + error.message;
            cameraStatusEl.style.color = '#ef4444';
            statusEl.textContent = 'Camera Error';
            statusEl.className = 'status disconnected';
          }
        }

        // Initialize when page loads
        window.addEventListener('DOMContentLoaded', () => {
          initCamera();
        });

        // Update video info periodically
        setInterval(updateVideoInfo, 1000);
        setInterval(updateApiStatus, 1000);
      </script>
    </body>
    </html>
  `;

  const debugHtmlPath = path.join(app.getPath('userData'), 'debug-camera.html');
  try {
    fs.writeFileSync(debugHtmlPath, debugHtmlContent, 'utf8');
    debugWindow.loadFile(debugHtmlPath);
  } catch (error) {
    console.error('Failed to write debug HTML file:', error);
    debugWindow.loadURL(`data:text/html;charset=UTF-8,${encodeURIComponent(debugHtmlContent)}`);
  }

  // Store reference to debug window
  debugWindow.on('closed', () => {
    debugWindow = null;
  });

  // Store main window reference for API updates
  debugWindow.mainWindow = mainWindow;
};

// Python backend server process
let pythonServer = null;

function startPythonServer() {
  const backendScript = path.join(__dirname, 'backend_server.py');
  const pythonCmd = process.platform === 'win32' ? 'python' : 'python3';
  
  console.log('Starting Python backend server...');
  console.log(`Python command: ${pythonCmd}`);
  console.log(`Backend script: ${backendScript}`);
  
  if (!fs.existsSync(backendScript)) {
    console.error('Backend server script not found!');
    console.error(`Expected at: ${backendScript}`);
    return;
  }
  
  pythonServer = spawn(pythonCmd, [backendScript], {
    cwd: __dirname,
    stdio: 'inherit',
    shell: true
  });
  
  pythonServer.on('error', (error) => {
    console.error('Failed to start Python server:', error);
    console.error('Make sure Python is installed and in your PATH');
  });
  
  pythonServer.on('exit', (code) => {
    console.log(`Python server exited with code ${code}`);
    pythonServer = null;
  });
  
  console.log('Python server started');
}

function stopPythonServer() {
  if (pythonServer) {
    console.log('Stopping Python server...');
    pythonServer.kill();
    pythonServer = null;
  }
}

app.whenReady().then(() => {
  // Start Python backend server
  startPythonServer();
  
  // Set up camera permissions - always allow camera and microphone
  session.defaultSession.setPermissionRequestHandler((webContents, permission, callback) => {
    const allowedPermissions = ['camera', 'microphone'];
    if (allowedPermissions.includes(permission)) {
      console.log(`Permission requested: ${permission} - ALLOWING`);
      callback(true); // Allow camera and microphone
    } else {
      console.log(`Permission requested: ${permission} - DENYING`);
      callback(false); // Deny other permissions
    }
  });

  // Set up device permission handlers - always allow camera and microphone
  session.defaultSession.setDevicePermissionHandler((details) => {
    if (details.deviceType === 'camera' || details.deviceType === 'microphone') {
      console.log(`Device permission requested: ${details.deviceType} - ALLOWING`);
      return true; // Allow camera and microphone access
    }
    console.log(`Device permission requested: ${details.deviceType} - DENYING`);
    return false;
  });

  // Request persistent permissions for camera
  session.defaultSession.setPermissionCheckHandler((webContents, permission, requestingOrigin, details) => {
    if (permission === 'camera' || permission === 'microphone') {
      console.log(`Permission check: ${permission} - ALLOWING`);
      return true;
    }
    return false;
  });

  createWindow();

  ipcMain.on('shell:close-window', (event) => {
    console.log('Received shell:close-window IPC message');
    const win = BrowserWindow.fromWebContents(event.sender);
    if (win && !win.isDestroyed()) {
      console.log('Closing window...');
      win.close();
    } else {
      console.error('Window not found or already destroyed');
    }
  });

  ipcMain.on('shell:resize-window', (event, dimensions = {}) => {
    const win = BrowserWindow.fromWebContents(event.sender);
    if (!win || win.isDestroyed()) {
      return;
    }

    const targetWidth = Number.isFinite(dimensions.width)
      ? Math.max(WINDOW_BOUNDS.width, Math.round(dimensions.width))
      : WINDOW_BOUNDS.width;

    const targetHeight = Number.isFinite(dimensions.height)
      ? Math.max(WINDOW_BOUNDS.minHeight, Math.min(WINDOW_BOUNDS.maxHeight, Math.round(dimensions.height)))
      : WINDOW_BOUNDS.minHeight;

    const [currentWidth, currentHeight] = win.getSize();
    if (currentWidth !== targetWidth || currentHeight !== targetHeight) {
      win.setSize(targetWidth, targetHeight);
    }
  });

  // IPC handlers for debug window communication
  ipcMain.on('update-debug-api-call', () => {
    if (debugWindow && !debugWindow.isDestroyed()) {
      debugWindow.webContents.send('api-call-update');
    }
  });

  ipcMain.on('update-debug-api-status', (event, data) => {
    if (debugWindow && !debugWindow.isDestroyed()) {
      debugWindow.webContents.send('api-status-update', data);
    }
  });

  // Show permission dialog with instructions
  ipcMain.on('show-permission-dialog', (event) => {
    const win = BrowserWindow.fromWebContents(event.sender);
    dialog.showMessageBox(win, {
      type: 'warning',
      title: '⚠️ Camera Permission Required',
      message: 'Camera Access Denied',
      detail: 'Camera access is being denied. Try these steps:\n\n' +
              '1. Check if another app is using the camera:\n' +
              '   • Close Zoom, Teams, Skype, etc.\n' +
              '   • Check Task Manager for camera processes\n\n' +
              '2. Verify Windows Settings:\n' +
              '   • "Let desktop apps access your camera" should be ON\n' +
              '   • Click "Open Windows Settings" to verify\n\n' +
              '3. Restart the app after making changes\n\n' +
              '4. If still not working:\n' +
              '   • Restart your computer\n' +
              '   • Update camera drivers\n' +
              '   • Check Windows Event Viewer for errors',
      buttons: ['Open Windows Settings', 'OK'],
      defaultId: 0,
      cancelId: 1
    }).then((result) => {
      if (result.response === 0) {
        // Open Windows Settings to Camera privacy
        shell.openExternal('ms-settings:privacy-webcam');
      }
    });
  });

  // Direct open camera settings
  ipcMain.on('open-camera-settings', () => {
    shell.openExternal('ms-settings:privacy-webcam');
  });

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  stopPythonServer();
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('before-quit', () => {
  stopPythonServer();
});

