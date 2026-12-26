using System.Printing;
using System.Windows;
using System.Windows.Documents;
using SabriOil.App.Printing;

namespace SabriOil.App.Dialogs;

public partial class PreviewWindow : Window
{
    private readonly Func<FlowDocument> _factory;
    private readonly string _title;

    public PreviewWindow(Func<FlowDocument> factory, string title)
    {
        InitializeComponent();
        _factory = factory;
        _title = title;
        Title = "معاينة: " + title;
        var doc = factory();
        doc.Foreground = System.Windows.Media.Brushes.Black;
        doc.Background = System.Windows.Media.Brushes.White;
        Reader.Document = doc;
        var queues = PrintTargets.Queues();
        PrinterBox.ItemsSource = queues;
        PrinterBox.SelectedItem = PrintTargets.Default(queues);
    }

    private void Print_Click(object sender, RoutedEventArgs e)
    {
        if (PrinterBox.SelectedItem is not PrintQueue q)
        {
            MessageBox.Show("ما في طابعة مثبتة. جرّب زر \"نافذة الطباعة\" أو ثبّت طابعة.", "تنبيه");
            return;
        }
        try { PrintHelper.PrintTo(q, _factory(), _title); }
        catch (Exception ex) { MessageBox.Show("فشلت الطباعة: " + ex.Message, "خطأ", MessageBoxButton.OK, MessageBoxImage.Error); }
    }

    private void Dialog_Click(object sender, RoutedEventArgs e) => PrintHelper.Print(_factory(), _title);
}
