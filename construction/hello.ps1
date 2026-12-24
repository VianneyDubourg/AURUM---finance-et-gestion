# Demande a Windows Hello (visage, empreinte ou code PIN Windows) de confirmer que c'est bien l'utilisateur.
# Compatible Windows PowerShell 5.1. Fichier en ASCII volontairement.
param([ValidateSet('check','verify')][string]$Action='check',
      [long]$Hwnd=0, [string]$MessageB64='')
$ErrorActionPreference='Stop'
try {
  Add-Type -AssemblyName System.Runtime.WindowsRuntime
  Add-Type -AssemblyName System.Windows.Forms
  $ucv=[Windows.Security.Credentials.UI.UserConsentVerifier,Windows.Security.Credentials.UI,ContentType=WindowsRuntime]
  $av=[Windows.Security.Credentials.UI.UserConsentVerifierAvailability,Windows.Security.Credentials.UI,ContentType=WindowsRuntime]
  $rt=[Windows.Security.Credentials.UI.UserConsentVerificationResult,Windows.Security.Credentials.UI,ContentType=WindowsRuntime]
  $asTask=[System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object {
    $_.Name -eq 'AsTask' -and $_.IsGenericMethod -and $_.GetParameters().Count -eq 1 -and
    $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1' } | Select-Object -First 1
  function Wait-Op($op,$type) {
    $t=$asTask.MakeGenericMethod($type).Invoke($null,@($op))
    while(-not $t.IsCompleted){ [System.Windows.Forms.Application]::DoEvents(); Start-Sleep -Milliseconds 30 }
    $t.GetAwaiter().GetResult()
  }
  $a=[string](Wait-Op ($ucv::CheckAvailabilityAsync()) $av)
  if($Action -eq 'check' -or $a -ne 'Available'){ [Console]::Out.WriteLine($a); exit 0 }

  $msg='Unlock'
  if($MessageB64){ $msg=[Text.Encoding]::UTF8.GetString([Convert]::FromBase64String($MessageB64)) }
  $op=$null
  if($Hwnd -ne 0){
    try {
      Add-Type -TypeDefinition @'
using System;
using System.Runtime.InteropServices;
[ComImport, Guid("39E050C3-4E74-441A-8DC0-B81104DF949C"), InterfaceType(ComInterfaceType.InterfaceIsIInspectable)]
public interface IUserConsentVerifierInterop {
  [PreserveSig] int RequestVerificationForWindowAsync(IntPtr hwnd,
    [MarshalAs(UnmanagedType.HString)] string message, [In] ref Guid riid,
    [MarshalAs(UnmanagedType.IInspectable)] out object op);
}
public static class HelloInterop {
  public static object Request(object factory, long hwnd, string message) {
    Guid iid = new Guid("FD596FFD-2318-558F-9DBE-D21DF43764A5");
    object op;
    Marshal.ThrowExceptionForHR(((IUserConsentVerifierInterop)factory)
      .RequestVerificationForWindowAsync(new IntPtr(hwnd), message, ref iid, out op));
    return op;
  }
}
'@
      $f=[System.Runtime.InteropServices.WindowsRuntime.WindowsRuntimeMarshal]::GetActivationFactory($ucv)
      $op=[HelloInterop]::Request($f,$Hwnd,$msg)
    } catch { $op=$null }
  }
  if($null -eq $op){ $op=$ucv::RequestVerificationAsync($msg) }   # no owner window
  [Console]::Out.WriteLine([string](Wait-Op $op $rt)); exit 0
} catch {
  [Console]::Error.WriteLine($_.Exception.GetBaseException().Message)
  [Console]::Out.WriteLine('Error'); exit 1
}
