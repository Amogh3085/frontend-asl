# PowerShell Commands to Run as Administrator

## Quick One-Liner (Copy and Paste)

Open PowerShell as Administrator, then run:

```powershell
cd "C:\Users\amogh\OneDrive\Desktop\ASL_project"; npm start
```

## Method 1: Run PowerShell Script

1. **Right-click** `run_as_admin.ps1`
2. Select **"Run with PowerShell"**
3. Click **"Yes"** when prompted for admin access

## Method 2: PowerShell Command (Auto-Elevate)

Open PowerShell (regular) and run:

```powershell
Start-Process powershell -Verb RunAs -ArgumentList "-NoProfile -ExecutionPolicy Bypass -Command `"cd 'C:\Users\amogh\OneDrive\Desktop\ASL_project'; npm start`""
```

## Method 3: Simple Command (If Already Admin)

If you already opened PowerShell as Administrator:

```powershell
cd "C:\Users\amogh\OneDrive\Desktop\ASL_project"
npm start
```

## Method 4: Create a Shortcut

1. Right-click on desktop → New → Shortcut
2. Location: `powershell.exe`
3. Arguments: `-NoProfile -ExecutionPolicy Bypass -Command "cd 'C:\Users\amogh\OneDrive\Desktop\ASL_project'; npm start"`
4. Click Next, name it "ASL Translator (Admin)"
5. Right-click the shortcut → Properties → Advanced → Check "Run as administrator"

## Quick Reference

**To open PowerShell as Admin:**
- Press `Windows Key + X`
- Select "Windows PowerShell (Admin)" or "Terminal (Admin)"
- OR Right-click Start button → "Windows PowerShell (Admin)"

**Then run:**
```powershell
cd "C:\Users\amogh\OneDrive\Desktop\ASL_project"
npm start
```

