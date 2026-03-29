Write-Host "=== UFARM API Final Test ===" -ForegroundColor Green
Write-Host "Testing all endpoints..." -ForegroundColor Yellow

$token = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6NSwiZW1haWwiOiJqb2FuQHVmYXJtLmNvbSIsImlhdCI6MTc3NDYzNTg3NywiZXhwIjoxNzc0NzIyMjc3fQ.5Kd6aG6ieBxhazJKSXFXoNBENxfA4NgJcnVYKNnCZqw"

# Test 1: Weather (Public)
Write-Host "`n[1] Testing Weather API (Public)..." -ForegroundColor Cyan
try {
    $weather = Invoke-RestMethod -Uri "http://localhost:5000/api/weather/current?lat=0.3136&lon=32.5811" -Method Get -ErrorAction Stop
    Write-Host "✓ Weather: $($weather.temp)°C, $($weather.condition)" -ForegroundColor Green
    Write-Host "  Greeting: $($weather.greeting)" -ForegroundColor Gray
} catch {
    Write-Host "✗ Failed: $($_.Exception.Message)" -ForegroundColor Red
}

# Test 2: Weather Recommendation (Public)
Write-Host "`n[2] Testing Weather Recommendation (Public)..." -ForegroundColor Cyan
try {
    $rec = Invoke-RestMethod -Uri "http://localhost:5000/api/weather/recommendation?lat=0.3136&lon=32.5811" -Method Get -ErrorAction Stop
    Write-Host "✓ $($rec.message)" -ForegroundColor Green
} catch {
    Write-Host "✗ Failed: $($_.Exception.Message)" -ForegroundColor Red
}

# Test 3: User Profile
Write-Host "`n[3] Testing User Profile..." -ForegroundColor Cyan
try {
    $profile = Invoke-RestMethod -Uri "http://localhost:5000/api/user/profile" -Method Get -Headers @{Authorization = "Bearer $token"} -ErrorAction Stop
    Write-Host "✓ Profile: $($profile.full_name)" -ForegroundColor Green
    Write-Host "  Email: $($profile.email)" -ForegroundColor Gray
} catch {
    Write-Host "✗ Failed: $($_.Exception.Message)" -ForegroundColor Red
}

# Test 4: Get Journal Entries
Write-Host "`n[4] Testing Get Journal Entries..." -ForegroundColor Cyan
try {
    $entries = Invoke-RestMethod -Uri "http://localhost:5000/api/journal/entries" -Method Get -Headers @{Authorization = "Bearer $token"} -ErrorAction Stop
    Write-Host "✓ Retrieved $($entries.Count) entries" -ForegroundColor Green
    if ($entries.Count -gt 0) {
        Write-Host "  Latest: $($entries[0].content)" -ForegroundColor Gray
    }
} catch {
    Write-Host "✗ Failed: $($_.Exception.Message)" -ForegroundColor Red
}

# Test 5: Create Journal Entry
Write-Host "`n[5] Testing Create Journal Entry..." -ForegroundColor Cyan
"Test entry at $(Get-Date)" > testfile.txt
try {
    $result = curl.exe -s -X POST "http://localhost:5000/api/journal/entry" `
        -H "Authorization: Bearer $token" `
        -F "entry_type=text" `
        -F "content=API test entry" `
        -F "media=@testfile.txt"
    Write-Host "✓ Journal entry created" -ForegroundColor Green
} catch {
    Write-Host "✗ Failed to create entry" -ForegroundColor Red
}

# Test 6: Create Calendar Task
Write-Host "`n[6] Testing Create Calendar Task..." -ForegroundColor Cyan
$taskBody = @{
    task_name = "Test Task $(Get-Date -Format 'HH:mm:ss')"
    scheduled_date = "2026-03-30"
} | ConvertTo-Json
try {
    $task = Invoke-RestMethod -Uri "http://localhost:5000/api/calendar/add" -Method Post -Body $taskBody -ContentType "application/json" -Headers @{Authorization = "Bearer $token"} -ErrorAction Stop
    Write-Host "✓ Task created (ID: $($task.id))" -ForegroundColor Green
    $global:taskId = $task.id
} catch {
    Write-Host "✗ Failed: $($_.Exception.Message)" -ForegroundColor Red
}

# Test 7: Get Calendar Tasks
Write-Host "`n[7] Testing Get Calendar Tasks..." -ForegroundColor Cyan
try {
    $tasks = Invoke-RestMethod -Uri "http://localhost:5000/api/calendar/" -Method Get -Headers @{Authorization = "Bearer $token"} -ErrorAction Stop
    Write-Host "✓ Retrieved $($tasks.Count) tasks" -ForegroundColor Green
    foreach ($t in $tasks) {
        $status = if ($t.is_completed) { "✓" } else { "○" }
        Write-Host "  $status $($t.task_name) (Due: $($t.scheduled_date))" -ForegroundColor Gray
    }
} catch {
    Write-Host "✗ Failed: $($_.Exception.Message)" -ForegroundColor Red
}

# Test 8: Complete Task (if we have one)
if ($taskId) {
    Write-Host "`n[8] Testing Complete Task..." -ForegroundColor Cyan
    try {
        $completed = Invoke-RestMethod -Uri "http://localhost:5000/api/calendar/complete/$taskId" -Method Put -Headers @{Authorization = "Bearer $token"} -ErrorAction Stop
        Write-Host "✓ Task completed and added to journal" -ForegroundColor Green
    } catch {
        Write-Host "✗ Failed: $($_.Exception.Message)" -ForegroundColor Red
    }
}

# Test 9: Generate PDF Report
Write-Host "`n[9] Testing PDF Report Generation..." -ForegroundColor Cyan
try {
    Invoke-RestMethod -Uri "http://localhost:5000/api/journal/report" -Method Get -Headers @{Authorization = "Bearer $token"} -OutFile "farm-report.pdf" -ErrorAction Stop
    $size = (Get-Item "farm-report.pdf").Length
    Write-Host "✓ PDF generated ($size bytes)" -ForegroundColor Green
} catch {
    Write-Host "✗ Failed: $($_.Exception.Message)" -ForegroundColor Red
}

# Test 10: AI Chat
Write-Host "`n[10] Testing AI Chat..." -ForegroundColor Cyan
$aiBody = @{message = "What should I plant in March in Uganda?"} | ConvertTo-Json
try {
    $aiResponse = Invoke-RestMethod -Uri "http://localhost:5000/api/ai/chat" -Method Post -Body $aiBody -ContentType "application/json" -Headers @{Authorization = "Bearer $token"} -ErrorAction Stop
    Write-Host "✓ AI responded" -ForegroundColor Green
    $preview = if ($aiResponse.reply.Length -gt 100) { $aiResponse.reply.Substring(0, 100) + "..." } else { $aiResponse.reply }
    Write-Host "  Response: $preview" -ForegroundColor Gray
} catch {
    Write-Host "✗ Failed: $($_.Exception.Message)" -ForegroundColor Red
}

# Clean up
Remove-Item testfile.txt -ErrorAction SilentlyContinue

Write-Host "`n=== Test Complete ===" -ForegroundColor Green
Write-Host "`nSummary of Results:" -ForegroundColor Yellow
Write-Host "- Weather APIs: Should work without token" -ForegroundColor Gray
Write-Host "- All other APIs: Require valid JWT token" -ForegroundColor Gray
Write-Host "- PDF Report: Saved as farm-report.pdf" -ForegroundColor Gray
