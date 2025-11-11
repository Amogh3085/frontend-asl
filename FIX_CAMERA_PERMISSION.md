# Fix Camera Permission Denied - Step by Step

## ⚠️ Important: Administrator ≠ Camera Permission

Running as administrator does NOT automatically grant camera access. Windows has separate privacy settings that must be enabled.

## Step-by-Step Fix

### Step 1: Open Windows Camera Privacy Settings

**Method A: Direct Link (Easiest)**
1. Press `Windows Key + R`
2. Type: `ms-settings:privacy-webcam`
3. Press Enter

**Method B: Through Settings**
1. Press `Windows Key + I` (opens Settings)
2. Click **Privacy & Security** (left sidebar)
3. Click **Camera** (in the list)

### Step 2: Enable ALL Three Toggles

You need to enable **THREE separate toggles**:

1. ✅ **"Camera access"** - Turn this ON
2. ✅ **"Let apps access your camera"** - Turn this ON  
3. ✅ **"Let desktop apps access your camera"** - Turn this ON ⚠️ **THIS IS THE KEY ONE!**

### Step 3: Check App-Specific Permissions

Scroll down to see if your app is listed. If you see "Electron" or "ASL Translator":
- Make sure it's set to **Allow**

### Step 4: Restart the App

1. **Close the app completely** (check Task Manager if needed)
2. **Wait 5 seconds**
3. **Reopen the app**

## Visual Guide

The settings page should look like this:

```
Privacy & Security > Camera
├── Camera access: [ON] ✅
├── Let apps access your camera: [ON] ✅
└── Let desktop apps access your camera: [ON] ✅ ← CRITICAL!
```

## Quick Test

1. Open Windows Camera app (search "Camera" in Start menu)
2. If Windows Camera works → Your camera hardware is fine, it's a permission issue
3. If Windows Camera doesn't work → Camera hardware/driver issue

## Still Not Working?

### Check 1: Is the Permission Dialog Showing?

When you run the app, you should see a dialog box. If you don't:
- The app might be crashing before it can show the dialog
- Check the console/terminal for error messages

### Check 2: Try This PowerShell Command

Open PowerShell as Admin and run:
```powershell
Start-Process "ms-settings:privacy-webcam"
```

This will open the exact settings page you need.

### Check 3: Reset Camera Permissions

1. Go to Settings > Privacy & Security > Camera
2. Turn OFF all three toggles
3. Restart your computer
4. Turn ON all three toggles again
5. Restart the app

### Check 4: Check Windows Event Viewer

1. Press `Windows Key + X` → Event Viewer
2. Go to Windows Logs > Application
3. Look for camera-related errors
4. This can tell you exactly what's blocking access

## Common Mistakes

❌ **Only enabling "Let apps access your camera"** - This is for UWP apps, not desktop apps
✅ **Must also enable "Let desktop apps access your camera"** - This is for Electron/desktop apps

❌ **Not restarting the app after changing settings**
✅ **Always restart the app after changing permissions**

❌ **Thinking administrator mode fixes it**
✅ **Administrator mode doesn't bypass Windows privacy settings**

## If Nothing Works

1. **Update Windows** - Some older versions have camera permission bugs
2. **Update camera drivers** - Device Manager > Cameras > Update driver
3. **Check antivirus** - Some antivirus software blocks camera access
4. **Try a different user account** - Test if it's account-specific

