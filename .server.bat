@echo off
powershell -NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -Command "^
$port = 3000; ^
$listener = $null; ^
for ($i = 0; $i -lt 10; $i++) { ^
    try { ^
        $listener = New-Object System.Net.HttpListener; ^
        $listener.Prefixes.Add('http://localhost:' + $port + '/'); ^
        $listener.Start(); ^
        break; ^
    } catch { ^
        $port++; ^
    } ^
} ^
if ($listener -and $listener.IsListening) { ^
    Start-Process ('http://localhost:' + $port); ^
    $root = $PSScriptRoot; ^
    while ($listener.IsListening) { ^
        $context = $listener.GetContext(); ^
        $req = $context.Request; ^
        $res = $context.Response; ^
        $rawPath = $req.Url.LocalPath; ^
        if ($rawPath -eq '/') { $rawPath = '/index.html' }; ^
        $filePath = Join-Path $root $rawPath.TrimStart('/'); ^
        if (Test-Path $filePath -PathType Leaf) { ^
            $bytes = [System.IO.File]::ReadAllBytes($filePath); ^
            $ext = [System.IO.Path]::GetExtension($filePath).ToLower(); ^
            $ct = 'application/octet-stream'; ^
            if ($ext -eq '.html') { $ct = 'text/html; charset=utf-8' } ^
            elseif ($ext -eq '.js') { $ct = 'application/javascript; charset=utf-8' } ^
            elseif ($ext -eq '.css') { $ct = 'text/css; charset=utf-8' } ^
            elseif ($ext -eq '.svg') { $ct = 'image/svg+xml' } ^
            elseif ($ext -eq '.jpg' -or $ext -eq '.jpeg') { $ct = 'image/jpeg' } ^
            elseif ($ext -eq '.png') { $ct = 'image/png' } ^
            elseif ($ext -eq '.woff2') { $ct = 'font/woff2' } ^
            elseif ($ext -eq '.ttf') { $ct = 'font/ttf' } ^
            $res.ContentType = $ct; ^
            $res.ContentLength64 = $bytes.Length; ^
            $res.OutputStream.Write($bytes, 0, $bytes.Length); ^
        } else { ^
            $res.StatusCode = 404; ^
        } ^
        $res.Close(); ^
    } ^
} ^
"
