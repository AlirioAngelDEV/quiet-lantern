Unicode true
!include "MUI2.nsh"
!include "x64.nsh"
!include "LogicLib.nsh"
!ifndef APP_BINARY
  !define APP_BINARY "..\desktop\target\release\quiet-lantern.exe"
!endif
!ifndef SETUP_OUTPUT
  !define SETUP_OUTPUT "QuietLantern-Setup.exe"
!endif

Name "Quiet Lantern"
OutFile "${SETUP_OUTPUT}"
InstallDir "$LOCALAPPDATA\Programs\Quiet Lantern"
RequestExecutionLevel user
SetCompressor /SOLID lzma
AutoCloseWindow true
ShowInstDetails nevershow
Icon "..\desktop\ui\ember.ico"
UninstallIcon "..\desktop\ui\ember.ico"
VIProductVersion "0.4.0.0"
VIAddVersionKey "ProductName" "Quiet Lantern"
VIAddVersionKey "CompanyName" "AlirioAngelDEV"
VIAddVersionKey "FileDescription" "Quiet Lantern · Windows x64"
VIAddVersionKey "LegalCopyright" "AlirioAngelDEV"
VIAddVersionKey "FileVersion" "0.4.0"

!define KEY "Software\Microsoft\Windows\CurrentVersion\Uninstall\QuietLantern"
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "English"
!insertmacro MUI_LANGUAGE "Spanish"

Function .onInit
  ${IfNot} ${RunningX64}
    MessageBox MB_ICONSTOP "Quiet Lantern requiere Windows de 64 bits. / 64-bit Windows required." /SD IDOK
    Abort
  ${EndIf}
  StrCpy $INSTDIR "$LOCALAPPDATA\Programs\Quiet Lantern"
  SetShellVarContext current
FunctionEnd

Section "Quiet Lantern"
  SetOutPath "$INSTDIR"
  File /oname=QuietLantern.exe "${APP_BINARY}"
  WriteUninstaller "$INSTDIR\Uninstall.exe"
  CreateShortCut "$SMPROGRAMS\Quiet Lantern.lnk" "$INSTDIR\QuietLantern.exe"
  CreateShortCut "$DESKTOP\Quiet Lantern.lnk" "$INSTDIR\QuietLantern.exe"
  WriteRegStr HKCU "${KEY}" "DisplayName" "Quiet Lantern"
  WriteRegStr HKCU "${KEY}" "DisplayVersion" "0.4.0"
  WriteRegStr HKCU "${KEY}" "DisplayIcon" "$INSTDIR\QuietLantern.exe"
  WriteRegStr HKCU "${KEY}" "Publisher" "AlirioAngelDEV"
  WriteRegStr HKCU "${KEY}" "UninstallString" '"$INSTDIR\Uninstall.exe"'
  WriteRegDWORD HKCU "${KEY}" "NoModify" 1
  WriteRegDWORD HKCU "${KEY}" "NoRepair" 1
  IfSilent done
  Exec '"$INSTDIR\QuietLantern.exe"'
  done:
SectionEnd

Section "Uninstall"
  SetShellVarContext current
  StrCpy $INSTDIR "$LOCALAPPDATA\Programs\Quiet Lantern"
  Delete "$INSTDIR\QuietLantern.exe"
  IfFileExists "$INSTDIR\QuietLantern.exe" 0 continue
    MessageBox MB_ICONSTOP "Cierra Quiet Lantern antes de desinstalar. / Close Quiet Lantern before uninstalling." /SD IDOK
    Abort
  continue:
  Delete "$DESKTOP\Quiet Lantern.lnk"
  Delete "$SMPROGRAMS\Quiet Lantern.lnk"
  Delete "$INSTDIR\Uninstall.exe"
  RMDir "$INSTDIR"
  DeleteRegKey HKCU "${KEY}"
SectionEnd
