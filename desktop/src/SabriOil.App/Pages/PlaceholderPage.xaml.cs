using System.Windows.Controls;

namespace SabriOil.App.Pages;

public partial class PlaceholderPage : UserControl
{
    public PlaceholderPage(string title)
    {
        InitializeComponent();
        TitleText.Text = title;
    }
}
