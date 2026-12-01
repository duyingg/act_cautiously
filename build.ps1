param([string]$SdkPath = 'C:\Users\duyin\AppData\Local\Android\Sdk', [string]$JavaPath = 'C:\Program Files\Java\jdk-21.0.11')
$ErrorActionPreference = 'Stop'
$projectPath = $PSScriptRoot
$buildPath = Join-Path $projectPath 'build'
$toolsPath = Join-Path $SdkPath 'build-tools\36.0.0'
$sdkAndroidJar = Join-Path $SdkPath 'platforms\android-36\android.jar'
$jarPath = Join-Path $JavaPath 'bin\jar.exe'
foreach ($folderName in @('gen','classes','dex')) {
    $generatedPath=Join-Path $buildPath $folderName
    if (Test-Path -LiteralPath $generatedPath) {
        $resolvedGeneratedPath=(Resolve-Path -LiteralPath $generatedPath).Path
        if ($resolvedGeneratedPath -ne $generatedPath -or !$resolvedGeneratedPath.StartsWith($buildPath + '\') -or ((Get-Item -LiteralPath $generatedPath).Attributes -band [IO.FileAttributes]::ReparsePoint)) { throw '生成目录路径不符合预期' }
        Remove-Item -LiteralPath $resolvedGeneratedPath -Recurse -Force
    }
}
New-Item -ItemType Directory -Force -Path $buildPath,(Join-Path $buildPath 'gen'),(Join-Path $buildPath 'classes'),(Join-Path $buildPath 'dex') | Out-Null
# javac closes its ZIP filesystem using canonical paths. A workspace copy avoids
# canonical-path access restrictions on the read-only SDK installation.
$androidJar = Join-Path $buildPath 'android.jar'
Copy-Item -LiteralPath $sdkAndroidJar -Destination $androidJar -Force
function Run-Step([string]$exe,[string[]]$arguments) {
    & $exe @arguments
    if ($LASTEXITCODE -ne 0) { throw "构建工具失败：$exe（退出码 $LASTEXITCODE）" }
}
Run-Step (Join-Path $toolsPath 'aapt2.exe') @('compile','--dir',(Join-Path $projectPath 'res'),'-o',(Join-Path $buildPath 'resources.zip'))
Run-Step (Join-Path $toolsPath 'aapt2.exe') @('link','-o',(Join-Path $buildPath 'base.apk'),'-I',$androidJar,'--manifest',(Join-Path $projectPath 'AndroidManifest.xml'),'--java',(Join-Path $buildPath 'gen'),(Join-Path $buildPath 'resources.zip'))
$javaFiles = @(Get-ChildItem -LiteralPath (Join-Path $projectPath 'src'),(Join-Path $buildPath 'gen') -Filter '*.java' -Recurse | ForEach-Object { $_.FullName })
Run-Step (Join-Path $JavaPath 'bin\javac.exe') (@('-encoding','UTF-8','--release','8','-classpath',$androidJar,'-d',(Join-Path $buildPath 'classes')) + $javaFiles)
Run-Step $jarPath @('--create','--file',(Join-Path $buildPath 'classes.jar'),'-C',(Join-Path $buildPath 'classes'),'.')
$env:JAVA_HOME=$JavaPath
Run-Step (Join-Path $toolsPath 'd8.bat') @('--lib',$androidJar,'--min-api','26','--output',(Join-Path $buildPath 'dex'),(Join-Path $buildPath 'classes.jar'))
Copy-Item -LiteralPath (Join-Path $buildPath 'base.apk') -Destination (Join-Path $buildPath 'unsigned.apk') -Force
$unsignedApk=Join-Path $buildPath 'unsigned.apk'
Run-Step $jarPath @('--update','--file',$unsignedApk,'-C',(Join-Path $buildPath 'dex'),'classes.dex')
# aapt2 on Windows writes backslashes into nested -A asset entry names. Add the
# assets with jar instead so Android WebView receives canonical slash paths.
Run-Step $jarPath @('--update','--file',$unsignedApk,'-C',$projectPath,'assets')
$assetEntries=& $jarPath '--list' '--file' $unsignedApk
foreach($asset in @('assets/index.html','assets/ui-cleanup.css','assets/skins/night-voyage/skin.css','assets/skins/night-voyage/skin.js','assets/skins/night-voyage/integration.css','assets/skins/night-voyage/assets/night-sea.png','assets/skins/night-voyage/assets/tide-orb.png','assets/skins/paper-lantern/skin.css','assets/skins/paper-lantern/skin.js','assets/skins/paper-lantern/integration.css','assets/skins/paper-lantern/assets/paper-ginkgo.png','assets/skins/paper-lantern/assets/ginkgo-fold-orb.png','assets/skins/ink-night/skin.css','assets/skins/ink-night/skin.js','assets/skins/ink-night/integration.css','assets/skins/moss-stone/skin.css','assets/skins/moss-stone/skin.js','assets/skins/moss-stone/integration.css','assets/skins/cloud-rest/skin.css','assets/skins/cloud-rest/skin.js','assets/skins/cloud-rest/integration.css','assets/skins/night-window/skin.css','assets/skins/night-window/skin.js','assets/skins/night-window/integration.css','assets/skins/night-window/assets/night-window.svg','assets/skins/night-window/assets/star-prism.svg','assets/skins/tea-garden/skin.css','assets/skins/tea-garden/skin.js','assets/skins/tea-garden/integration.css','assets/skins/tea-garden/assets/tea-garden.png','assets/skins/tea-garden/assets/matcha-bowl.png','assets/skins/flower-path/skin.css','assets/skins/flower-path/skin.js','assets/skins/flower-path/integration.css','assets/skins/flower-path/assets/wildflower-path.png','assets/skins/flower-path/assets/meadow-orb.png','assets/skins/stellar-core/skin.css','assets/skins/stellar-core/skin.js','assets/skins/stellar-core/integration.css','assets/skins/stellar-core/assets/orbital-observatory.png','assets/skins/stellar-core/assets/plasma-core.png','assets/skins/clear-reef/skin.css','assets/skins/clear-reef/skin.js','assets/skins/clear-reef/integration.css','assets/skins/clear-reef/assets/sunlit-reef.png','assets/skins/clear-reef/assets/pearl-shell.png','assets/skin-runtime.css')) {
    if($assetEntries -notcontains $asset) { throw "APK 缺少规范路径资源：$asset" }
}
if($assetEntries -match '^assets/art/(pages|emotions)/') { throw 'APK 中仍包含已归档的旧版图片' }
if($assetEntries -match '^assets/skins\\qianting\\') { throw 'APK 中仍存在 Windows 反斜杠皮肤资源路径' }
Run-Step (Join-Path $toolsPath 'zipalign.exe') @('-f','-p','4',(Join-Path $buildPath 'unsigned.apk'),(Join-Path $buildPath 'aligned.apk'))
$keyPath=Join-Path $projectPath 'prototype.keystore'
if (!(Test-Path -LiteralPath $keyPath)) {
    Run-Step (Join-Path $JavaPath 'bin\keytool.exe') @('-genkeypair','-keystore',$keyPath,'-storepass','shenxing-prototype','-keypass','shenxing-prototype','-alias','prototype','-keyalg','RSA','-keysize','2048','-validity','3650','-dname','CN=Shenxing Prototype, O=Local Prototype, C=CN')
}
$apkPath=Join-Path $buildPath 'shenxing-v1.3.28.apk'
Run-Step (Join-Path $toolsPath 'apksigner.bat') @('sign','--ks',$keyPath,'--ks-key-alias','prototype','--ks-pass','pass:shenxing-prototype','--key-pass','pass:shenxing-prototype','--out',$apkPath,(Join-Path $buildPath 'aligned.apk'))
Run-Step (Join-Path $toolsPath 'apksigner.bat') @('verify','--verbose',$apkPath)
Write-Output "APK 已生成：$apkPath"








