# How to Enable Camera Access

## Quick Steps for Windows

### Method 1: Using Windows Settings (Recommended)

1. **Open Windows Settings**
   - Press `Windows Key + I`
   - OR Right-click the Start button → Settings

2. **Navigate to Camera Privacy**
   - Go to **Privacy & Security** → **Camera**
   - OR Search for "Camera privacy settings" in the search bar

3. **Enable Camera Access**
   - Turn **ON** the toggle for **"Camera access"**
   - Turn **ON** the toggle for **"Let apps access your camera"**

4. **Allow Desktop Apps** (Important!)
   - Scroll down to **"Let desktop apps access your camera"**
   - Turn **ON** this toggle
   - This is crucial for Electron apps!

5. **Restart the Application**
   - Close the ASL Translator app completely
   - Reopen it

### Method 2: Using the App's Permission Dialog

When you run the app and it requests camera access:
1. A dialog will appear if permission is denied
2. Click **"Open Windows Settings"** button
3. This will take you directly to the Camera privacy page
4. Follow steps 3-5 from Method 1

### Method 3: Check for Other Apps Using Camera

Sometimes another app is using the camera:
1. Close all apps that might use the camera (Zoom, Teams, Skype, etc.)
2. Check Task Manager for any camera processes
3. Restart your computer if needed

## Verify Camera is Working

1. **Check the Debug Window**
   - The debug camera window should show your camera feed
   - If it shows "Camera Error", permissions are likely the issue

2. **Check Windows Camera App**
   - Open the Windows Camera app
   - If it works there, the camera hardware is fine
   - The issue is with app permissions

## Troubleshooting

### "Camera permission denied" Error
- Make sure **"Let desktop apps access your camera"** is ON
- This is different from just "Let apps access your camera"
- Desktop apps need separate permission

### "No camera found" Error
- Check if camera hardware is connected
- Try the Windows Camera app first
- Update camera drivers if needed

### Camera Works in Browser but Not in App
- Electron apps need desktop app permissions
- Make sure the desktop app toggle is enabled
- Restart the app after changing permissions

## Still Having Issues?

1. Check the console for error messages
2. Look at the debug camera window status
3. Try running the app as Administrator (right-click → Run as administrator)
4. Check Windows Event Viewer for camera-related errors

