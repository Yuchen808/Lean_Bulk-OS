# 注册 Windows 任务「LBOS Recovery」：每天 05:15–07:45 每 5 分钟、以及每次登录（电脑早上关着时开机补跑）跑一次 lb.mjs recovery。
# 命令本身能重复跑：没有新导出就什么都不写。删除：Unregister-ScheduledTask -TaskName 'LBOS Recovery' -Confirm:$false
$vbs = Join-Path $PSScriptRoot 'recovery_task.vbs'
$a = New-ScheduledTaskAction -Execute 'wscript.exe' -Argument "`"$vbs`""
$t1 = New-ScheduledTaskTrigger -Daily -At 05:15
$t1.Repetition = (New-ScheduledTaskTrigger -Once -At 05:15 -RepetitionInterval (New-TimeSpan -Minutes 5) -RepetitionDuration (New-TimeSpan -Minutes 150)).Repetition
$t2 = New-ScheduledTaskTrigger -AtLogOn -User $env:USERNAME
$t2.Delay = 'PT2M'
$s = New-ScheduledTaskSettingsSet -StartWhenAvailable -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -ExecutionTimeLimit (New-TimeSpan -Minutes 5) -MultipleInstances IgnoreNew
Register-ScheduledTask -TaskName 'LBOS Recovery' -Action $a -Trigger $t1, $t2 -Settings $s -Description 'Lean Bulk OS：收早上的 recovery 导出，打分写云端 + 天复盘睡眠h（repo tools/recovery_task.ps1）' -Force | Out-Null
Get-ScheduledTask -TaskName 'LBOS Recovery' | Select-Object TaskName, State
