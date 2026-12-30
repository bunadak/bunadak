; Notis Pro kurulumu (Inno Setup 6.3 veya üstü)
; 1) Uygulamayı "Notis.exe" adıyla bu klasöre koy (ad önemli: kısayollar ve kapatma bu ada bakar)
; 2) Bu dosyayı Inno Setup ile aç, Compile'a bas. Kurulum "cikti" klasörüne düşer.
; Yeni sürümde yalnız aşağıdaki iki satırı değiştir. AppId'ye DOKUNMA: eski kurulumun üstüne güncelleme onunla olur.
#define Tarih "2026.12.30"
#define Surum "5.5.0"

[Setup]
AppId={{8F3C1A57-6D42-4B9E-9C21-NOTISPRO0001}
AppName=Notis
AppVersion={#Tarih}
AppPublisher=Notis
VersionInfoVersion={#Surum}
DefaultDirName={localappdata}\Notis
DefaultGroupName=Notis
DisableProgramGroupPage=yes
PrivilegesRequired=lowest
ArchitecturesInstallIn64BitMode=x64compatible
SetupIconFile=..\build\windows\icon.ico
UninstallDisplayIcon={app}\notis.ico
OutputDir=cikti
OutputBaseFilename=Notis_Kurulum_Pro_{#StringChange(Tarih, ".", "_")}_v{#Surum}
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
Source: "..\build\windows\icon.ico"; DestDir: "{app}"; DestName: "notis.ico"; Flags: ignoreversion

[Icons]
Name: "{autodesktop}\Notis"; Filename: "{app}\Notis.exe"; IconFilename: "{app}\notis.ico"; Tasks: desktopicon
Name: "{autoprograms}\Notis"; Filename: "{app}\Notis.exe"; IconFilename: "{app}\notis.ico"; Tasks: startmenuicon

[Run]
Filename: "{app}\Notis.exe"; Description: "Notis'i başlat"; Flags: nowait postinstall skipifsilent

[Code]
function Calistir(const Dosya, Ek: String): Integer;
begin
  if not Exec(ExpandConstant(Dosya), Ek, '', SW_HIDE, ewWaitUntilTerminated, Result) then
    Result := -1;
end;

{ Windows'un süreç listesine sorar. Sorulamazsa "açık" sayılır, süre dolunca zorla kapatma devreye girer. }
function Acik(const Ad: String): Boolean;
var
  Konum, Hizmet, Liste: Variant;
begin
  Result := True;
  try
    Konum := CreateOleObject('WbemScripting.SWbemLocator');
    Hizmet := Konum.ConnectServer('.', 'root\cimv2');
    Liste := Hizmet.ExecQuery('SELECT Name FROM Win32_Process WHERE Name="' + Ad + '"');
    Result := Liste.Count > 0;
  except
  end;
end;

{ Açık Notis önce KENDİSİ kapansın: kapanırken son çizimi kaydeder. 10 saniyede kapanmazsa (kayıt
  olmamış olabilir) kullanıcıya sorulur; hayır derse kurulum başlamaz, çalışma kaybolmaz. }
function Kapat(const Ad: String): Boolean;
var
  I: Integer;
begin
  Result := True;
  { 128: böyle bir uygulama çalışmıyor }
  I := Calistir('{sys}\taskkill.exe', '/IM "' + Ad + '"');
  if (I = 128) or (I = -1) then
    Exit;
  for I := 1 to 20 do
  begin
    Sleep(500);
    if not Acik(Ad) then
      Exit;
  end;
  Result := SuppressibleMsgBox('Notis hâlâ açık ve kapanmadı. Kaydedilmemiş bir çalışman olabilir.' + #13#10#13#10 +
    'Zorla kapatılsın mı? "Hayır" dersen kurulum durur; Notis''i kendin kapatıp yeniden deneyebilirsin.',
    mbConfirmation, MB_YESNO or MB_DEFBUTTON2, IDYES) = IDYES;
  if Result then
    Calistir('{sys}\taskkill.exe', '/F /IM "' + Ad + '"');
end;

{ "Notis Pro.exe": zip'ten açılan kurulumsuz sürüm. Açık kalırsa kurulan sürüm yerine o öne gelir. }
function InitializeSetup: Boolean;
begin
  Result := Kapat('Notis.exe') and Kapat('Notis Pro.exe');
end;

function InitializeUninstall: Boolean;
begin
  Result := Kapat('Notis.exe');
end;
