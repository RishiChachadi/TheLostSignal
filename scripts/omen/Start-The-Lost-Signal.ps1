$ErrorActionPreference = 'Stop'
$root = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot 'game'))
$index = Join-Path $root 'index.html'
if (-not [IO.File]::Exists($index)) { throw 'Extract the entire zip before launching.' }

$mime = @{
    '.html' = 'text/html; charset=utf-8'
    '.js' = 'text/javascript; charset=utf-8'
    '.css' = 'text/css; charset=utf-8'
    '.json' = 'application/json'
    '.webp' = 'image/webp'
    '.ogg' = 'audio/ogg'
    '.png' = 'image/png'
    '.glb' = 'model/gltf-binary'
    '.md' = 'text/plain; charset=utf-8'
    '.txt' = 'text/plain; charset=utf-8'
}

function Send-File($stream, [string]$method, [string]$path, [string]$status, [string]$type) {
    $payload = [byte[]]@()
    if ($path) { $payload = [IO.File]::ReadAllBytes($path) }
    $header = "HTTP/1.1 ${status}`r`nContent-Type: ${type}`r`nContent-Length: $($payload.Length)`r`nConnection: close`r`nX-Content-Type-Options: nosniff`r`n`r`n"
    $bytes = [Text.Encoding]::ASCII.GetBytes($header)
    $stream.Write($bytes, 0, $bytes.Length)
    if ($method -eq 'GET' -and $payload.Length) {
        $stream.Write($payload, 0, $payload.Length)
    }
}

$listener = [Net.Sockets.TcpListener]::new([Net.IPAddress]::Loopback, 4173)
try {
    $listener.Start()
    $url = 'http://127.0.0.1:4173/'
    Write-Host "The Lost Signal is ready at $url"
    Write-Host 'Keep this window open while playing. Press Ctrl+C to stop.'
    Start-Process $url

    while ($true) {
        $client = $listener.AcceptTcpClient()
        try {
            $client.ReceiveTimeout = 2500
            $client.SendTimeout = 5000
            $stream = $client.GetStream()
            $reader = [IO.StreamReader]::new($stream, [Text.Encoding]::ASCII)
            $request = $reader.ReadLine()
            if ($request -notmatch '^(GET|HEAD) (/\S*) HTTP/1\.[01]$') { continue }
            $method = $Matches[1]
            $route = $Matches[2].Split('?')[0]
            for ($line = $reader.ReadLine(); $line; $line = $reader.ReadLine()) {}
            $relative = [Uri]::UnescapeDataString($route.TrimStart('/'))
            if (-not $relative) { $relative = 'index.html' }
            $file = [IO.Path]::GetFullPath((Join-Path $root $relative))
            $inGame = $file.StartsWith($root + [IO.Path]::DirectorySeparatorChar, [StringComparison]::OrdinalIgnoreCase)
            if ($inGame -and [IO.File]::Exists($file)) {
                $type = $mime[[IO.Path]::GetExtension($file)]
                if (-not $type) { $type = 'application/octet-stream' }
                Send-File $stream $method $file '200 OK' $type
            } else {
                Send-File $stream $method '' '404 Not Found' 'text/plain'
            }
        } catch [IO.IOException] {
            # Browsers may cancel a request or preconnect without sending one.
        } catch [ArgumentException] {
            # Ignore invalid paths and continue serving the next browser request.
        } finally {
            $client.Close()
        }
    }
} finally {
    $listener.Stop()
}
