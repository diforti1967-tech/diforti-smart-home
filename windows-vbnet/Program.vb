' =====================================================================
'  CASA DIFORTI — punto di ingresso dell'applicazione Windows
'  by Diforti Giuseppe · Orzinuovi (BS) · 379 1990551
' =====================================================================
Imports System
Imports System.Windows.Forms

Namespace DifortiSmartHome
    Friend Module Program
        <STAThread>
        Sub Main()
            ' Requisiti moderni per rendering e DPI
            Application.SetHighDpiMode(HighDpiMode.PerMonitorV2)
            Application.EnableVisualStyles()
            Application.SetCompatibleTextRenderingDefault(False)

            Try
                Application.Run(New MainForm())
            Catch ex As Exception
                MessageBox.Show("Errore di avvio di Casa Diforti:" & Environment.NewLine & ex.ToString(),
                                "Casa Diforti", MessageBoxButtons.OK, MessageBoxIcon.Error)
            End Try
        End Sub
    End Module
End Namespace
