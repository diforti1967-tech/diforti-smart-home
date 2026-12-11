' =====================================================================
'  CASA DIFORTI — Diforti Smart Home
'  Applicazione Windows Forms (VB.NET) che avvia e controlla la
'  piattaforma Casa Diforti dal desktop Windows.
'
'  by Diforti Giuseppe · Orzinuovi (BS) · 379 1990551
'  Richiede Visual Studio 2022 e .NET 8 (Windows)
'
'  FUNZIONI
'   - Apre l'interfaccia web Casa Diforti in una finestra nativa
'   - Verifica lo stato del server (/api/health)
'   - Avvia e arresta il server Node.js
'   - Configura le credenziali Tuya (/api/tuya/config)
'   - Mostra la cronologia eventi locale
' =====================================================================

Imports System.Drawing
Imports System.Net.Http
Imports System.Text
Imports System.Text.Json
Imports System.Diagnostics
Imports System.Windows.Forms

Public Class MainForm
    Inherits Form

    ' ---------------- configurazione ----------------
    Friend Const SERVER_BASE As String = "http://localhost:8080"
    Private Const OWNER_NAME As String = "Diforti Giuseppe"
    Private Const OWNER_CITY As String = "Orzinuovi (BS)"
    Private Const OWNER_PHONE As String = "379 1990551"
    Private Const OWNER_MAIL As String = "diforti@hotmail.it"
    Private Const APP_VERSION As String = "12.0.0"

    ' ---------------- controlli ----------------
    Private WithEvents WebView As New WebBrowser() With {
        .Dock = DockStyle.Fill,
        .ScriptErrorsSuppressed = True,
        .IsWebBrowserContextMenuEnabled = True
    }
    Private WithEvents BtnStart As New Button()
    Private WithEvents BtnStop As New Button()
    Private WithEvents BtnReload As New Button()
    Private WithEvents BtnHealth As New Button()
    Private WithEvents BtnTuya As New Button()
    Private WithEvents BtnBrowser As New Button()
    Private WithEvents Timer1 As New Timer()
    Private lblStatus As New Label()
    Private lblInfo As New Label()
    Private txtLog As New TextBox()
    Private serverProcess As Process

    Private Shared ReadOnly http As New HttpClient() With {.Timeout = TimeSpan.FromSeconds(8)}

    ' ---------------- avvio ----------------
    Public Sub New()
        MyBase.New()
        Me.Text = "Casa Diforti — " & OWNER_NAME & " · " & OWNER_CITY
        Me.Width = 1280
        Me.Height = 860
        Me.MinimumSize = New Size(900, 620)
        Me.StartPosition = FormStartPosition.CenterScreen
        Me.BackColor = Color.FromArgb(5, 11, 20)
        Me.ForeColor = Color.FromArgb(234, 242, 255)
        Me.Font = New Font("Segoe UI", 9.5F)
        BuildUi()
        AddHandler Me.Load, AddressOf OnLoad
        AddHandler Me.FormClosing, AddressOf OnClosing
    End Sub

    Private Sub BuildUi()
        ' ---- barra superiore ----
        Dim bar As New Panel() With {.Dock = DockStyle.Top, .Height = 58, .BackColor = Color.FromArgb(10, 20, 34)}

        Dim logo As New Label() With {
            .Text = "◉  CASA DIFORTI",
            .Font = New Font("Segoe UI Semibold", 14, FontStyle.Bold),
            .ForeColor = Color.FromArgb(46, 230, 214),
            .Left = 16, .Top = 14, .Width = 230, .AutoSize = False
        }

        BtnStart.Text = "▶  Avvia server"
        BtnStart.SetBounds(250, 13, 132, 32)
        StyleButton(BtnStart, Color.FromArgb(46, 230, 214), Color.FromArgb(4, 18, 15))

        BtnStop.Text = "■  Arresta"
        BtnStop.SetBounds(390, 13, 104, 32)
        StyleButton(BtnStop, Color.FromArgb(255, 95, 109), Color.White)

        BtnReload.Text = "⟳  Ricarica"
        BtnReload.SetBounds(502, 13, 104, 32)
        StyleButton(BtnReload, Color.FromArgb(255, 255, 255), Color.FromArgb(10, 20, 34))
        BtnReload.BackColor = Color.FromArgb(255, 255, 255, 22)

        BtnHealth.Text = "♥  Stato"
        BtnHealth.SetBounds(614, 13, 92, 32)
        StyleButton(BtnHealth, Color.FromArgb(255, 255, 255), Color.FromArgb(10, 20, 34))

        BtnTuya.Text = "☁  Tuya"
        BtnTuya.SetBounds(714, 13, 92, 32)
        StyleButton(BtnTuya, Color.FromArgb(255, 255, 255), Color.FromArgb(10, 20, 34))

        BtnBrowser.Text = "⛶  Browser"
        BtnBrowser.SetBounds(814, 13, 104, 32)
        StyleButton(BtnBrowser, Color.FromArgb(255, 255, 255), Color.FromArgb(10, 20, 34))

        lblStatus.Text = "●  Server non avviato"
        lblStatus.ForeColor = Color.FromArgb(255, 184, 77)
        lblStatus.SetBounds(935, 20, 300, 22)
        lblStatus.Anchor = AnchorStyles.Top Or AnchorStyles.Right
        lblStatus.TextAlign = ContentAlignment.MiddleRight

        bar.Controls.AddRange(New Control() {logo, BtnStart, BtnStop, BtnReload, BtnHealth, BtnTuya, BtnBrowser, lblStatus})

        ' ---- barra inferiore + log ----
        Dim bottom As New Panel() With {.Dock = DockStyle.Bottom, .Height = 150, .BackColor = Color.FromArgb(8, 17, 32)}
        txtLog.Multiline = True
        txtLog.ScrollBars = ScrollBars.Vertical
        txtLog.ReadOnly = True
        txtLog.Dock = DockStyle.Fill
        txtLog.BackColor = Color.FromArgb(4, 9, 15)
        txtLog.ForeColor = Color.FromArgb(169, 230, 255)
        txtLog.Font = New Font("Consolas", 9)
        txtLog.BorderStyle = BorderStyle.None

        lblInfo.Text = "Diforti Smart Home v" & APP_VERSION & "   ·   " & OWNER_NAME & "   ·   " & OWNER_CITY &
                       "   ·   " & OWNER_PHONE & "   ·   " & OWNER_MAIL
        lblInfo.Dock = DockStyle.Bottom
        lblInfo.Height = 24
        lblInfo.TextAlign = ContentAlignment.MiddleCenter
        lblInfo.ForeColor = Color.FromArgb(110, 130, 155)
        lblInfo.BackColor = Color.FromArgb(8, 17, 32)

        bottom.Controls.Add(txtLog)
        bottom.Controls.Add(lblInfo)

        Me.Controls.Add(WebView)
        Me.Controls.Add(bottom)
        Me.Controls.Add(bar)
    End Sub

    Private Sub StyleButton(b As Button, back As Color, fore As Color)
        b.FlatStyle = FlatStyle.Flat
        b.FlatAppearance.BorderColor = Color.FromArgb(60, 110, 170)
        b.FlatAppearance.BorderSize = 1
        b.BackColor = If(back = Color.White, Color.FromArgb(20, 34, 54), back)
        b.ForeColor = If(fore = Color.FromArgb(10, 20, 34), Color.FromArgb(234, 242, 255), fore)
        b.Font = New Font("Segoe UI", 9.5F, FontStyle.Bold)
        b.Cursor = Cursors.Hand
    End Sub

    ' ---------------- eventi ----------------
    Private Sub OnLoad(sender As Object, e As EventArgs)
        Log("Casa Diforti " & APP_VERSION & " — avvio applicazione desktop")
        Log("Proprietario: " & OWNER_NAME & " · " & OWNER_CITY)
        Log("Server atteso: " & SERVER_BASE)
        Timer1.Interval = 5000
        Timer1.Start()
        CheckHealthAsync()
        WebView.Navigate(SERVER_BASE)
    End Sub

    Private Sub OnClosing(sender As Object, e As FormClosingEventArgs)
        If serverProcess IsNot Nothing AndAlso Not serverProcess.HasExited Then
            Try
                serverProcess.Kill()
                Log("Server arrestato alla chiusura.")
            Catch ex As Exception
                Log("Impossibile arrestare il server: " & ex.Message)
            End Try
        End If
    End Sub

    Private Async Sub BtnHealth_Click(sender As Object, e As EventArgs) Handles BtnHealth.Click
        Await CheckHealthAsync()
    End Sub

    Private Async Function CheckHealthAsync() As Task
        Try
            Dim json = Await http.GetStringAsync(SERVER_BASE & "/api/health")
            Using doc = JsonDocument.Parse(json)
                Dim root = doc.RootElement
                lblStatus.Text = "●  Online · v" & root.GetProperty("version").GetString() &
                                 " · " & root.GetProperty("uptime").GetInt32() & " s"
                lblStatus.ForeColor = Color.FromArgb(61, 220, 151)
                Log("Health OK · versione " & root.GetProperty("version").GetString() &
                    " · node " & root.GetProperty("node").GetString() &
                    " · Tuya " & If(root.GetProperty("tuyaConfigured").GetBoolean(), "configurato", "da configurare"))
            End Using
        Catch ex As Exception
            lblStatus.Text = "●  Offline — avvia il server"
            lblStatus.ForeColor = Color.FromArgb(255, 95, 109)
            Log("Server non raggiungibile: " & ex.Message)
        End Try
    End Function

    Private Sub BtnStart_Click(sender As Object, e As EventArgs) Handles BtnStart.Click
        If serverProcess IsNot Nothing AndAlso Not serverProcess.HasExited Then
            Log("Il server è già in esecuzione.")
            Return
        End If
        Try
            Dim psi As New ProcessStartInfo()
            psi.FileName = "node"
            psi.Arguments = "server/index.js"
            psi.WorkingDirectory = IO.Path.GetFullPath(IO.Path.Combine(Application.StartupPath, "..\..\.."))
            psi.UseShellExecute = False
            psi.CreateNoWindow = True
            psi.RedirectStandardOutput = True
            psi.RedirectStandardError = True

            serverProcess = Process.Start(psi)
            AddHandler serverProcess.OutputDataReceived, Sub(s, ev) If ev.Data IsNot Nothing Then LogAsync(ev.Data)
            AddHandler serverProcess.ErrorDataReceived, Sub(s, ev) If ev.Data IsNot Nothing Then LogAsync("[err] " & ev.Data)
            serverProcess.BeginOutputReadLine()
            serverProcess.BeginErrorReadLine()
            Log("Server avviato · PID " & serverProcess.Id)
            Threading.Thread.Sleep(1500)
            WebView.Navigate(SERVER_BASE)
            CheckHealthAsync()
        Catch ex As Exception
            Log("Errore avvio server: " & ex.Message)
            MessageBox.Show("Impossibile avviare Node.js." & Environment.NewLine &
                            "Verifica che Node sia installato e che la cartella del progetto sia corretta." &
                            Environment.NewLine & Environment.NewLine & ex.Message,
                            "Casa Diforti", MessageBoxButtons.OK, MessageBoxIcon.Warning)
        End Try
    End Sub

    Private Sub BtnStop_Click(sender As Object, e As EventArgs) Handles BtnStop.Click
        If serverProcess Is Nothing OrElse serverProcess.HasExited Then
            Log("Nessun server da arrestare.")
            Return
        End If
        Try
            serverProcess.Kill()
            Log("Server arrestato.")
            lblStatus.Text = "●  Server arrestato"
            lblStatus.ForeColor = Color.FromArgb(255, 184, 77)
        Catch ex As Exception
            Log("Errore arresto: " & ex.Message)
        End Try
    End Sub

    Private Sub BtnReload_Click(sender As Object, e As EventArgs) Handles BtnReload.Click
        WebView.Refresh(WebBrowserRefreshOption.Completely)
        Log("Interfaccia ricaricata.")
    End Sub

    Private Sub BtnBrowser_Click(sender As Object, e As EventArgs) Handles BtnBrowser.Click
        Process.Start(New ProcessStartInfo(SERVER_BASE) With {.UseShellExecute = True})
        Log("Aperto nel browser predefinito.")
    End Sub

    Private Sub BtnTuya_Click(sender As Object, e As EventArgs) Handles BtnTuya.Click
        Using dlg As New TuyaConfigForm()
            If dlg.ShowDialog(Me) = DialogResult.OK Then
                Log("Credenziali Tuya inviate al server (regione " & dlg.Region & ").")
                CheckHealthAsync()
            End If
        End Using
    End Sub

    Private Sub Timer1_Tick(sender As Object, e As EventArgs) Handles Timer1.Tick
        CheckHealthAsync()
    End Sub

    ' ---------------- log ----------------
    Private Sub Log(msg As String)
        Dim line = DateTime.Now.ToString("HH:mm:ss") & "  " & msg & Environment.NewLine
        If txtLog.InvokeRequired Then
            txtLog.BeginInvoke(New Action(Sub() Log(msg)))
        Else
            txtLog.AppendText(line)
        End If
    End Sub

    Private Sub LogAsync(msg As String)
        If txtLog.IsHandleCreated Then
            txtLog.BeginInvoke(New Action(Sub() txtLog.AppendText("           " & msg & Environment.NewLine)))
        End If
    End Sub

End Class

' =====================================================================
'  Finestra di configurazione Tuya
' =====================================================================
Public Class TuyaConfigForm
    Inherits Form

    Public ReadOnly Property Region As String
        Get
            Return CStr(cmbRegion.SelectedItem)
        End Get
    End Property

    Private txtId As New TextBox()
    Private txtSecret As New TextBox()
    Private cmbRegion As New ComboBox()
    Private WithEvents btnSave As New Button()
    Private WithEvents btnCancel As New Button()
    Private Shared ReadOnly http As New HttpClient()

    Public Sub New()
        Me.Text = "Configurazione Tuya — Casa Diforti"
        Me.Width = 520
        Me.Height = 330
        Me.StartPosition = FormStartPosition.CenterParent
        Me.FormBorderStyle = FormBorderStyle.FixedDialog
        Me.MaximizeBox = False
        Me.MinimizeBox = False
        Me.BackColor = Color.FromArgb(13, 23, 38)
        Me.ForeColor = Color.FromArgb(234, 242, 255)

        Dim lbl1 As New Label() With {.Text = "Client ID (Access ID)"}
        lbl1.SetBounds(24, 20, 300, 20)
        txtId.SetBounds(24, 42, 450, 26)

        Dim lbl2 As New Label() With {.Text = "Client Secret (Access Secret)"}
        lbl2.SetBounds(24, 78, 300, 20)
        txtSecret.SetBounds(24, 100, 450, 26)
        txtSecret.UseSystemPasswordChar = True

        Dim lbl3 As New Label() With {.Text = "Regione"}
        lbl3.SetBounds(24, 136, 120, 20)
        cmbRegion.SetBounds(120, 133, 160, 26)
        cmbRegion.DropDownStyle = ComboBoxStyle.DropDownList
        cmbRegion.Items.AddRange(New Object() {"eu", "us", "cn", "in", "ea"})
        cmbRegion.SelectedIndex = 0

        Dim lblHelp As New Label() With {
            .Text = "iot.tuya.com → Cloud → Development → Create Cloud Project" & Environment.NewLine &
                    "Il secret viene inviato al server locale e salvato in /data con permessi 600.",
            .ForeColor = Color.FromArgb(110, 130, 155)
        }
        lblHelp.SetBounds(24, 170, 460, 44)

        btnSave.Text = "Salva sul server"
        btnSave.SetBounds(250, 228, 140, 32)
        btnSave.FlatStyle = FlatStyle.Flat
        btnSave.BackColor = Color.FromArgb(46, 230, 214)
        btnSave.ForeColor = Color.FromArgb(4, 18, 15)

        btnCancel.Text = "Annulla"
        btnCancel.SetBounds(396, 228, 80, 32)
        btnCancel.FlatStyle = FlatStyle.Flat
        btnCancel.DialogResult = DialogResult.Cancel

        Me.Controls.AddRange(New Control() {lbl1, txtId, lbl2, txtSecret, lbl3, cmbRegion, lblHelp, btnSave, btnCancel})
        Me.AcceptButton = btnSave
        Me.CancelButton = btnCancel
    End Sub

    Private Async Sub btnSave_Click(sender As Object, e As EventArgs) Handles btnSave.Click
        If txtId.Text.Trim().Length = 0 OrElse txtSecret.Text.Trim().Length = 0 Then
            MessageBox.Show("Inserisci Client ID e Client Secret.", "Casa Diforti", MessageBoxButtons.OK, MessageBoxIcon.Warning)
            Return
        End If
        Try
            Dim payload = New With {
                .clientId = txtId.Text.Trim(),
                .secret = txtSecret.Text.Trim(),
                .region = CStr(cmbRegion.SelectedItem)
            }
            Dim content = New StringContent(JsonSerializer.Serialize(payload), Encoding.UTF8, "application/json")
            Dim resp = Await http.PostAsync(MainForm.SERVER_BASE & "/api/tuya/config", content)
            If resp.IsSuccessStatusCode Then
                MessageBox.Show("Credenziali Tuya salvate sul server.", "Casa Diforti", MessageBoxButtons.OK, MessageBoxIcon.Information)
                Me.DialogResult = DialogResult.OK
                Me.Close()
            Else
                MessageBox.Show("Il server ha risposto: " & resp.StatusCode.ToString(), "Casa Diforti", MessageBoxButtons.OK, MessageBoxIcon.Error)
            End If
        Catch ex As Exception
            MessageBox.Show("Server non raggiungibile: avvia prima il server Casa Diforti." & Environment.NewLine & ex.Message,
                            "Casa Diforti", MessageBoxButtons.OK, MessageBoxIcon.Warning)
        End Try
    End Sub

    Private Sub btnCancel_Click(sender As Object, e As EventArgs) Handles btnCancel.Click
        Me.Close()
    End Sub
End Class
