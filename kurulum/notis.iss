; Notis kurulumu (Inno Setup 6.3)
; Notis.exe ve notis.ico bu dosyanın yanında dursun, Inno Setup ile aç, Compile'a bas.
; Yeni sürümde yalnız tarihi değiştir. AppId'ye dokunma: eskisinin üstüne güncelleme onunla olur.
#define Tarih "2026.12.30"

[Setup]
AppId={{8F3C1A57-6D42-4B9E-9C21-NOTISPRO0001}
AppName=Notis
AppVersion={#Tarih}
AppPublisher=Notis
DefaultDirName={localappdata}\Notis
DefaultGroupName=Notis
DisableProgramGroupPage=yes
PrivilegesRequired=lowest
ArchitecturesInstallIn64BitMode=x64compatible
SetupIconFile=notis.ico
UninstallDisplayIcon={app}\notis.ico
OutputDir=cikti
OutputBaseFilename=Notis_Kurulum_Pro_{#StringChange(Tarih, ".", "_")}
Compression=lzma2
SolidCompression=yes
RestartApplications=no
WizardStyle=modern

[Languages]
Name: "turkish"; MessagesFile: "compiler:Languages\Turkish.isl"

[Tasks]
Name: "desktopicon"; Description: "Masaüstü kısayolu oluştur"; GroupDescription: "Kısayollar:"
Name: "startmenuicon"; Description: "Başlat menüsü kısayolu oluştur"; GroupDescription: "Kısayollar:"

[Files]
Source: "Notis.exe"; DestDir: "{app}"; Flags: ignoreversion
Source: "notis.ico"; DestDir: "{app}"; Flags: ignoreversion

[Icons]
Name: "{autodesktop}\Notis"; Filename: "{app}\Notis.exe"; IconFilename: "{app}\notis.ico"; Tasks: desktopicon
Name: "{autoprograms}\Notis"; Filename: "{app}\Notis.exe"; IconFilename: "{app}\notis.ico"; Tasks: startmenuicon

[Run]
Filename: "{app}\Notis.exe"; Description: "Notis'i başlat"; Flags: nowait postinstall skipifsilent

[UninstallDelete]
Type: filesandordirs; Name: "{app}"

[Code]
procedure KillNotis;
var
  ResultCode: Integer;
begin
  Exec(ExpandConstant('{sys}\taskkill.exe'), '/F /IM Notis.exe', '', SW_HIDE, ewWaitUntilTerminated, ResultCode);
end;

function InitializeSetup: Boolean;
begin
  KillNotis;
  Result := True;
end;

function InitializeUninstall: Boolean;
begin
  KillNotis;
  Result := True;
end;
