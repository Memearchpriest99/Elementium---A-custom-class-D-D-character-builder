@echo off
rem Rebuilds Elementium.exe (in the project root) from launcher\Launcher.cs.
"%WINDIR%\Microsoft.NET\Framework64\v4.0.30319\csc.exe" /nologo /target:winexe /r:System.Windows.Forms.dll /out:"%~dp0..\Elementium.exe" "%~dp0Launcher.cs"
