param(
    [Parameter(Mandatory = $true)]
    [ValidatePattern("^https?://")]
    [string]$BaseUrl,

    # Skip the real Server Action POSTs, for example when a proxy is known to break origin validation.
    [switch]$SkipServerActions
)

$ErrorActionPreference = "Stop"
$base = $BaseUrl.TrimEnd("/")
$baseOrigin = ([System.Uri]$base).GetLeftPart([System.UriPartial]::Authority)
$http = [System.Net.Http.HttpClient]::new()
$http.Timeout = [TimeSpan]::FromSeconds(60)

function Assert-Response {
    param(
        [string]$Path,
        [int]$ExpectedStatus,
        [string]$ExpectedContent,
        [hashtable]$ExpectedHeaders = @{}
    )

    try {
        $response = Invoke-WebRequest -Uri "$base$Path" -SkipHttpErrorCheck
    }
    catch {
        throw "Request to $Path failed: $($_.Exception.Message)"
    }

    if ($response.StatusCode -ne $ExpectedStatus) {
        throw "$Path returned $($response.StatusCode); expected $ExpectedStatus."
    }

    if ($ExpectedContent -and $response.Content -notmatch [regex]::Escape($ExpectedContent)) {
        throw "$Path did not contain expected content: $ExpectedContent"
    }

    foreach ($header in $ExpectedHeaders.GetEnumerator()) {
        $actual = $response.Headers[$header.Key] -join ","
        if ($actual -ne $header.Value) {
            throw "$Path header $($header.Key) was '$actual'; expected '$($header.Value)'."
        }
    }

    Write-Host "PASS $Path ($ExpectedStatus)"
}

function Assert-Redirect {
    param(
        [string]$Path,
        [int]$ExpectedStatus,
        [string]$ExpectedLocation
    )

    $handler = [System.Net.Http.HttpClientHandler]::new()
    $handler.AllowAutoRedirect = $false
    $client = [System.Net.Http.HttpClient]::new($handler)

    try {
        $response = $client.GetAsync("$base$Path").GetAwaiter().GetResult()
        $statusCode = [int]$response.StatusCode
        $location = $response.Headers.Location.OriginalString

        if ($statusCode -ne $ExpectedStatus) {
            throw "$Path returned $statusCode; expected $ExpectedStatus."
        }

        if ($location -ne $ExpectedLocation) {
            throw "$Path redirected to '$location'; expected '$ExpectedLocation'."
        }

        Write-Host "PASS $Path ($ExpectedStatus -> $ExpectedLocation)"
    }
    finally {
        $client.Dispose()
        $handler.Dispose()
    }
}

function Assert-Streaming {
    param(
        [string]$Path,
        [string]$FirstMarker,
        [string[]]$FinalMarkers,
        [double]$MinimumGapSeconds = 1.0
    )

    $request = [System.Net.Http.HttpRequestMessage]::new([System.Net.Http.HttpMethod]::Get, "$base$Path")
    $request.Headers.TryAddWithoutValidation("Accept-Encoding", "identity") | Out-Null
    $clock = [System.Diagnostics.Stopwatch]::StartNew()
    $response = $http.SendAsync($request, [System.Net.Http.HttpCompletionOption]::ResponseHeadersRead).GetAwaiter().GetResult()

    try {
        if ([int]$response.StatusCode -ne 200) {
            throw "$Path returned $([int]$response.StatusCode); expected 200."
        }

        $stream = $response.Content.ReadAsStreamAsync().GetAwaiter().GetResult()
        $reader = [System.IO.StreamReader]::new($stream, [System.Text.Encoding]::UTF8)
        $buffer = [char[]]::new(4096)
        $text = [System.Text.StringBuilder]::new()
        $firstSeen = $null

        while (($read = $reader.Read($buffer, 0, $buffer.Length)) -gt 0) {
            [void]$text.Append($buffer, 0, $read)
            if ($null -eq $firstSeen -and $text.ToString().Contains($FirstMarker)) {
                $firstSeen = $clock.Elapsed.TotalSeconds
            }
        }
        $completed = $clock.Elapsed.TotalSeconds
        $body = $text.ToString()
    }
    finally {
        $response.Dispose()
    }

    if ($null -eq $firstSeen) {
        throw "$Path never contained the first marker '$FirstMarker'."
    }
    foreach ($marker in $FinalMarkers) {
        if (-not $body.Contains($marker)) {
            throw "$Path did not contain expected content: $marker"
        }
    }

    $gap = $completed - $firstSeen
    $timing = "first marker {0:N2}s, complete {1:N2}s, gap {2:N2}s" -f $firstSeen, $completed, $gap
    if ($gap -lt $MinimumGapSeconds) {
        throw "$Path appears buffered ($timing); expected the first marker at least $MinimumGapSeconds s before completion."
    }

    Write-Host "PASS $Path streamed ($timing)"
}

function Get-GeneratedAt {
    param([string]$Path)

    $response = Invoke-WebRequest -Uri "$base$Path" -SkipHttpErrorCheck
    if ($response.StatusCode -ne 200) {
        throw "$Path returned $($response.StatusCode); expected 200."
    }
    $match = [regex]::Match($response.Content, 'data-generated-at="([^"]+)"')
    if (-not $match.Success) {
        throw "$Path did not contain a data-generated-at timestamp."
    }

    [pscustomobject]@{
        Value = $match.Groups[1].Value
        Cache = ($response.Headers["x-nextjs-cache"] -join ",")
    }
}

function Wait-GeneratedAtChange {
    param(
        [string]$Path,
        [string]$Previous,
        [int]$Attempts = 8
    )

    for ($attempt = 1; $attempt -le $Attempts; $attempt++) {
        $current = Get-GeneratedAt -Path $Path
        if ($current.Value -ne $Previous) {
            return $current
        }
        Start-Sleep -Seconds 1
    }

    throw "$Path still returned generated timestamp $Previous after $Attempts attempts."
}

function Get-StableGeneratedAt {
    param([string]$Path)

    # A STALE response is the stale-while-revalidate reply for an expired entry; wait for the regenerated one.
    $first = Get-GeneratedAt -Path $Path
    for ($attempt = 0; $first.Cache -eq "STALE" -and $attempt -lt 6; $attempt++) {
        Start-Sleep -Milliseconds 500
        $first = Get-GeneratedAt -Path $Path
    }
    $second = Get-GeneratedAt -Path $Path
    if ($first.Value -ne $second.Value) {
        throw "$Path returned different timestamps for requests inside the cache window: $($first.Value), $($second.Value)."
    }

    $second
}

function Assert-TimeBasedIsr {
    param(
        [string]$Path,
        [int]$RevalidateSeconds
    )

    $cached = Get-StableGeneratedAt -Path $Path
    Write-Host "PASS $Path cached ($($cached.Value), x-nextjs-cache $($cached.Cache))"

    Start-Sleep -Seconds ($RevalidateSeconds + 1)
    $fresh = Wait-GeneratedAtChange -Path $Path -Previous $cached.Value
    Write-Host "PASS $Path regenerated after ${RevalidateSeconds}s ($($cached.Value) -> $($fresh.Value), x-nextjs-cache $($fresh.Cache))"
}

function Assert-OnDemandRevalidation {
    param(
        [string]$Path,
        [string]$Tag
    )

    $cached = Get-StableGeneratedAt -Path $Path

    $rejected = Invoke-WebRequest -Uri "$base/api/revalidate?tag=not-allowed" -Method Post -SkipHttpErrorCheck
    if ($rejected.StatusCode -ne 400) {
        throw "/api/revalidate accepted an unknown tag with status $($rejected.StatusCode); expected 400."
    }

    $response = Invoke-WebRequest -Uri "$base/api/revalidate?tag=$Tag" -Method Post -SkipHttpErrorCheck
    if ($response.StatusCode -ne 200 -or $response.Content -notmatch '"revalidated":true') {
        throw "/api/revalidate?tag=$Tag returned $($response.StatusCode): $($response.Content)"
    }

    $fresh = Wait-GeneratedAtChange -Path $Path -Previous $cached.Value -Attempts 5
    Write-Host "PASS $Path revalidated on demand by tag $Tag ($($cached.Value) -> $($fresh.Value))"
}

function Invoke-ServerAction {
    param(
        [string]$Origin,
        [string]$Name
    )

    $page = Invoke-WebRequest -Uri "$base/server-action"
    $field = [regex]::Match($page.Content, 'name="\$ACTION_\d+:0" value="([^"]+)"')
    if (-not $field.Success) {
        throw "/server-action did not render the progressive-enhancement action field."
    }
    $actionId = ([System.Net.WebUtility]::HtmlDecode($field.Groups[1].Value) | ConvertFrom-Json).id
    if (-not $actionId) {
        throw "/server-action action field did not contain an action id."
    }

    # Same multipart shape React's encodeReply produces for useActionState(prevState, formData).
    $form = [System.Net.Http.MultipartFormDataContent]::new()
    $form.Add([System.Net.Http.StringContent]::new($Name), "_1_name")
    $form.Add([System.Net.Http.StringContent]::new('[{"message":"","success":false},"$K1"]'), "0")

    $request = [System.Net.Http.HttpRequestMessage]::new([System.Net.Http.HttpMethod]::Post, "$base/server-action")
    $request.Headers.TryAddWithoutValidation("Next-Action", $actionId) | Out-Null
    $request.Headers.TryAddWithoutValidation("Origin", $Origin) | Out-Null
    $request.Headers.TryAddWithoutValidation("Accept", "text/x-component") | Out-Null
    $request.Content = $form

    $response = $http.SendAsync($request).GetAwaiter().GetResult()
    try {
        [pscustomobject]@{
            ActionId = $actionId
            Status   = [int]$response.StatusCode
            Body     = $response.Content.ReadAsStringAsync().GetAwaiter().GetResult()
        }
    }
    finally {
        $response.Dispose()
    }
}

function Assert-ServerAction {
    $name = "verify-$([guid]::NewGuid().ToString('N').Substring(0, 8))"
    $sameOrigin = Invoke-ServerAction -Origin $baseOrigin -Name $name
    if ($sameOrigin.Status -ne 200 -or -not $sameOrigin.Body.Contains("Server action received: $name")) {
        throw "Server Action POST with Origin $baseOrigin returned $($sameOrigin.Status): $($sameOrigin.Body.Trim())"
    }
    Write-Host "PASS /server-action POST Next-Action $($sameOrigin.ActionId) with Origin $baseOrigin (200)"

    $crossOrigin = Invoke-ServerAction -Origin "https://evil.example" -Name $name
    if ($crossOrigin.Status -eq 200 -or $crossOrigin.Body.Contains("Server action received")) {
        throw "Cross-origin Server Action POST was accepted with status $($crossOrigin.Status)."
    }
    Write-Host "PASS /server-action rejects Origin https://evil.example ($($crossOrigin.Status))"
}

Assert-Response -Path "/" -ExpectedStatus 200 -ExpectedContent "Next.js App Router is running"
Assert-Response -Path "/" -ExpectedStatus 200 -ExpectedContent "/_next/static/chunks/"
Assert-Response -Path "/dynamic" -ExpectedStatus 200 -ExpectedContent "Dynamic server-rendered page"
Assert-Response -Path "/products/widget-1" -ExpectedStatus 200 -ExpectedContent "Widget 1"
Assert-Response -Path "/products/unknown" -ExpectedStatus 404 -ExpectedContent "Next.js page not found"
Assert-Response -Path "/api/version" -ExpectedStatus 200 -ExpectedContent '"app":"app-service-builder-nextjs"'
Assert-Response -Path "/api/health" -ExpectedStatus 200 -ExpectedContent '"status":"ok"'
Assert-Response -Path "/health" -ExpectedStatus 200 -ExpectedContent '"status":"ok"'
Assert-Response -Path "/middleware-check" -ExpectedStatus 200 -ExpectedContent "Proxy check reached the App Router" -ExpectedHeaders @{
    "x-builder-apps-proxy" = "active"
}
Assert-Response -Path "/server-action" -ExpectedStatus 200 -ExpectedContent "Submit data to the server"
Assert-Response -Path "/shape.png" -ExpectedStatus 200 -ExpectedContent ""
Assert-Response -Path "/_next/image?url=%2Fshape.png&w=256&q=75" -ExpectedStatus 200 -ExpectedContent ""
Assert-Redirect -Path "/legacy" -ExpectedStatus 307 -ExpectedLocation "/"
Assert-Response -Path "/missing-page" -ExpectedStatus 404 -ExpectedContent "Next.js page not found"
if ($SkipServerActions) {
    Write-Host "SKIP /server-action POST (-SkipServerActions)"
}
else {
    Assert-ServerAction
}
Assert-Streaming -Path "/streaming" -FirstMarker 'data-streaming="shell"' -FinalMarkers @('data-streaming="fallback"', 'data-streaming="resolved"')
Assert-Streaming -Path "/api/stream" -FirstMarker "chunk 1 of 5" -FinalMarkers (1..5 | ForEach-Object { "chunk $_ of 5" })
Assert-OnDemandRevalidation -Path "/isr/on-demand" -Tag "isr-on-demand"
Assert-TimeBasedIsr -Path "/isr" -RevalidateSeconds 10

$http.Dispose()
Write-Host "All Next.js App Router endpoint checks passed."
