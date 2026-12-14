' Windows 任务「LBOS Recovery」调用：不弹窗地跑 node tools/lb.mjs recovery，输出追加到 %USERPROFILE%\.claude\scripts\lbos_recovery.log
' 注册：powershell -File tools/recovery_task.ps1
Set fso = CreateObject("Scripting.FileSystemObject")
root = fso.GetParentFolderName(fso.GetParentFolderName(WScript.ScriptFullName))
logf = CreateObject("WScript.Shell").ExpandEnvironmentStrings("%USERPROFILE%") & "\.claude\scripts\lbos_recovery.log"
cmd = "cmd /c cd /d """ & root & """ && echo [%date% %time%] >> """ & logf & """ && node tools\lb.mjs recovery >> """ & logf & """ 2>&1"
CreateObject("WScript.Shell").Run cmd, 0, True
