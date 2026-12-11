' =====================================================================
'  CASA DIFORTI — designer parziale (la UI è costruita in MainForm.vb)
'  Questo file esiste per compatibilità con la vista Designer di Visual Studio.
' =====================================================================
Namespace DifortiSmartHome
    Partial Public Class MainForm
        Private components As System.ComponentModel.IContainer

        Protected Overrides Sub Dispose(disposing As Boolean)
            If disposing AndAlso components IsNot Nothing Then
                components.Dispose()
            End If
            MyBase.Dispose(disposing)
        End Sub

        Private Sub InitializeComponent()
            Me.components = New System.ComponentModel.Container()
            Me.Text = "Casa Diforti — Diforti Smart Home"
        End Sub
    End Class
End Namespace
