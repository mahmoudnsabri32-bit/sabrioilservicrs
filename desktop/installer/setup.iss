#ifndef AppVersion
  #define AppVersion "0.4.1"
#endif
[Setup]
AppId={{6D4A1E0B-5B7C-4C1E-9A3B-5AB21A0C0001}
AppName=Sabri Oil Services
AppVersion={#AppVersion}
AppPublisher=Sabri Oil Service
DefaultDirName={autopf}\Sabri Oil Services
DefaultGroupName=Sabri Oil Services
PrivilegesRequired=lowest
ArchitecturesAllowed=x64
ArchitecturesInstallIn64BitMode=x64
OutputDir=..\dist
OutputBaseFilename=SabriOilServices-Setup
Compression=lzma2
SolidCompression=yes
SetupIconFile=..\src\SabriOil.App\Assets\icon.ico
UninstallDisplayIcon={app}\SabriOilServices.exe
WizardStyle=modern

[Tasks]
Name: "desktopicon"; Description: "إنشاء أيقونة على سطح المكتب"; Flags: checkedonce

[Files]
Source: "..\publish\SabriOilServices.exe"; DestDir: "{app}"; Flags: ignoreversion

[Icons]
Name: "{group}\Sabri Oil Services"; Filename: "{app}\SabriOilServices.exe"
Name: "{autodesktop}\Sabri Oil Services"; Filename: "{app}\SabriOilServices.exe"; Tasks: desktopicon

[Run]
Filename: "{app}\SabriOilServices.exe"; Flags: nowait; Check: IsUpdate
Filename: "{app}\SabriOilServices.exe"; Description: "تشغيل البرنامج"; Flags: nowait postinstall skipifsilent

[Code]
function IsUpdate: Boolean;
begin
  Result := ExpandConstant('{param:UPDATE|0}') = '1';
end;
