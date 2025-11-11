# How to Run as Administrator

## Method 1: Run from Command Prompt/PowerShell (Recommended)

1. **Open PowerShell or Command Prompt as Administrator:**
   - Press `Windows Key + X`
   - Select **"Windows PowerShell (Admin)"** or **"Terminal (Admin)"**
   - OR Right-click Start button → **"Windows PowerShell (Admin)"**

2. **Navigate to your project folder:**
   ```powershell
   cd "C:\Users\amogh\OneDrive\Desktop\ASL_project"
   ```

3. **Run the app:**
   ```powershell
   npm start
   ```

## Method 2: Run Electron Directly as Admin

1. **Open PowerShell as Administrator** (same as Method 1, step 1)

2. **Navigate to project folder:**
   ```powershell
   cd "C:\Users\amogh\OneDrive\Desktop\ASL_project"
   ```

3. **Run Electron directly:**
   ```powershell
   npx electron . --run-as-admin
   ```

## Method 3: Create a Shortcut (Easiest for Future Use)

1. **Create a batch file:**
   - Create a new file called `run_as_admin.bat` in your project folder
   - Add this content:
   ```batch
   @echo off
   cd /d "%~dp0"
   npm start
   ```

2. **Right-click the batch file** → **Properties**

3. **Click "Advanced"** button

4. **Check "Run as administrator"**

5. **Click OK** twice

6. **Double-click the batch file** to run (it will always run as admin)

## Method 4: Right-Click Method (If you have a built executable)

If you've built the app into an `.exe` file:

1. **Find the `.exe` file** (usually in `dist` or `release` folder)

2. **Right-click** on the `.exe` file

3. **Select "Run as administrator"**

## Quick PowerShell Command (One-liner)

Open PowerShell as Admin and run:
```powershell
cd "C:\Users\amogh\OneDrive\Desktop\ASL_project"; npm start
```

## Verify You're Running as Admin

When running as administrator:
- The window title may show "Administrator" 
- You might see a UAC (User Account Control) prompt asking for permission
- Some system operations will work that didn't before

## Note

Running as administrator gives the app elevated permissions, which can help with:
- Camera access issues
- File system permissions
- Network permissions
- System resource access

However, you should only run as admin if you trust the application, as it has full system access.

