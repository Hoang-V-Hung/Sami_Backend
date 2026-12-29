# Run inside PowerShell. Only the current process and its children use the URL.
$ErrorActionPreference = 'Stop'
while ($true) {
    Write-Host 'Neon > Connect > tat Connection pooling > Copy snippet.'
    Read-Host 'Quay lai day, chi nhan Enter (khong dan URL). Ctrl+C de huy' -AsSecureString | Out-Null
    $text = [string](Get-Clipboard -Raw)
    $links = [regex]::Matches($text, '(?i)postgres(?:ql)?://[^\s''"`<>]+')
    if ($links.Count -ne 1) {
        Write-Warning 'Can copy dung mot chuoi ket noi PostgreSQL. Hay thu lai.'
        continue
    }

    $url = $links[0].Value
    $db = $null
    if (-not [Uri]::TryCreate($url, [UriKind]::Absolute, [ref]$db) -or
        $db.DnsSafeHost -notlike '*.neon.tech' -or $db.AbsolutePath -cne '/neondb' -or
        $db.Query -notmatch '[?&]sslmode=(require|verify-ca|verify-full)(&|$)') {
        Write-Warning 'Can URL Neon cua database neondb co SSL. Kiem tra lai trong Neon.'
        continue
    }
    if ($db.DnsSafeHost -like '*-pooler.*') {
        Write-Warning 'Hay tat Connection pooling truoc khi copy.'
        continue
    }
    if ($db.UserInfo -cnotmatch '^neondb_owner:.+$' -or
        [Uri]::UnescapeDataString($db.UserInfo) -match ':\*+$') {
        Write-Warning 'Chon role neondb_owner va dung Copy snippet de lay du mat khau.'
        continue
    }

    $env:DATABASE_URL = $url
    Write-Host "Da dat DATABASE_URL cho terminal nay: $($db.DnsSafeHost) / neondb"
    Write-Host 'Chua ket noi hay thay doi database.'
    break
}
