$ErrorActionPreference = "Stop"
$toolsUrl = "https://dl.google.com/android/repository/commandlinetools-win-11076708_latest.zip"
$tempZip = "$env:TEMP\cmdline-tools.zip"
$androidHome = "$env:LOCALAPPDATA\Android\Sdk"
$cmdlineToolsDir = "$androidHome\cmdline-tools"
$latestDir = "$cmdlineToolsDir\latest"

Write-Host "Creating directories..."
if (!(Test-Path $androidHome)) { New-Item -ItemType Directory -Path $androidHome -Force | Out-Null }
if (!(Test-Path $cmdlineToolsDir)) { New-Item -ItemType Directory -Path $cmdlineToolsDir -Force | Out-Null }

Write-Host "Downloading Android Command Line Tools..."
Invoke-WebRequest -Uri $toolsUrl -OutFile $tempZip

Write-Host "Extracting..."
Expand-Archive -Path $tempZip -DestinationPath $cmdlineToolsDir -Force
# The extracted folder is usually named "cmdline-tools" inside the destination.
# We need to move its contents to "latest" to respect the new SDK layout.
if (Test-Path "$cmdlineToolsDir\cmdline-tools") {
    Rename-Item -Path "$cmdlineToolsDir\cmdline-tools" -NewName "latest"
}

Write-Host "Removing temp zip..."
Remove-Item $tempZip

Write-Host "Setting environment variables for this session..."
$env:ANDROID_HOME = $androidHome
$env:Path += ";$androidHome\cmdline-tools\latest\bin;$androidHome\platform-tools"

# Set persistently
[Environment]::SetEnvironmentVariable("ANDROID_HOME", $androidHome, "User")
$userPath = [Environment]::GetEnvironmentVariable("Path", "User")
if ($userPath -notmatch "cmdline-tools\\latest\\bin") {
    [Environment]::SetEnvironmentVariable("Path", "$userPath;$androidHome\cmdline-tools\latest\bin;$androidHome\platform-tools", "User")
}

Write-Host "Accepting licenses and installing packages..."
$sdkmanager = "$latestDir\bin\sdkmanager.bat"

# Auto-accept licenses
cmd.exe /c "yes | `"$sdkmanager`" --licenses"

# Install basics
cmd.exe /c "`"$sdkmanager`" `"platform-tools`" `"platforms;android-34`" `"build-tools;34.0.0`""

Write-Host "Android SDK Setup Complete."
